// Blind testers: Codex agents play the game from pictures only (npm run playtest -- <what>...).
//   proof                    checks that an agent cannot read the project
//   control                  one agent with both notebooks: must win
//   duo                      two agents, one notebook each: must win
//   solo-butler, solo-glassmaker   one agent, one notebook: must lose
//   pause                    waits for the user's go-ahead, and keeps the same Codex login
// Stops at the first unexpected result. Reports go to playtests/, which is not committed.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium, type Browser } from '@playwright/test';
import { createServer } from 'vite';
import { GAME } from '../src/game/selected.ts';
import type { Player } from '../src/game/rules.ts';
import { CHROMIUM } from './chromium.ts';
import { notebookFonts, notebookHtml } from './notebook-html.ts';
import { createCodexTester, createPrivateFolder, logIn, logOut, type CodexTester } from './playtest/codex.ts';
import { PARTNER_SCHEMA, PROMPTS, SCREEN } from './playtest/prompts.ts';
import { playGame, type Outcome } from './playtest/referee.ts';

const PORT = 5197;
const LIMITS = { attempts: 10, turns: 60 };

interface Run {
  readonly title: string;
  /** Notebooks of each tester. The first tester holds the mouse. */
  readonly notebooks: readonly (readonly Player[])[];
  readonly situation: string;
  readonly mustWin: boolean;
}
const RUNS: Partial<Record<string, Run>> = {
  control: { title: 'Témoin : un agent, deux carnets', notebooks: [[1, 2]], situation: PROMPTS.control, mustWin: true },
  duo: { title: 'Duo : deux agents, un carnet chacun', notebooks: [[1], [2]], situation: PROMPTS.duo, mustWin: true },
  'solo-butler': { title: 'Seul avec le carnet du majordome', notebooks: [[1]], situation: PROMPTS.solo, mustWin: false },
  'solo-glassmaker': { title: 'Seul avec le carnet du verrier', notebooks: [[2]], situation: PROMPTS.solo, mustWin: false },
};

/** One picture per page, as on a phone. */
async function notebookPictures(browser: Browser, player: Player): Promise<Buffer[]> {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.setContent(notebookHtml(GAME, player, await notebookFonts()));
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const pictures: Buffer[] = [];
  for (const section of await page.locator('section').all()) pictures.push(await section.screenshot());
  await page.close();
  return pictures;
}

async function usageLines(testers: readonly CodexTester[]): Promise<string[]> {
  const usages = (await Promise.all(testers.map((tester) => tester.usage()))).filter((usage) => !!usage);
  const tokens = usages.reduce((total, { last }) => total + last.tokens, 0);
  const first = usages[0]?.first.windows ?? [];
  const last = usages.map((usage) => usage.last.windows);
  return [
    `- Jetons : ${tokens.toLocaleString('fr-FR')}`,
    ...first.map(({ minutes, usedPercent }, i) => {
      const after = Math.max(...last.map((windows) => windows[i]?.usedPercent ?? 0));
      return `- Quota sur ${minutes / 60} h : ${usedPercent} % après la première requête, ${after} % à la fin`;
    }),
  ];
}

async function toolLine(testers: readonly CodexTester[]): Promise<string> {
  const uses = (await Promise.all(testers.map((tester) => tester.toolUses()))).flat();
  return `- Tentatives d'outil sans effet : ${uses.length}${uses.length ? ` (${uses.map(({ name }) => name).join(', ')})` : ''}`;
}

function report({ title, mustWin }: Run, outcome: Outcome, details: readonly string[]): string {
  const list = (name: string, items: readonly string[]) => [`### ${name}`, ...(items.length ? items.map((item) => `- ${item}`) : ['- Rien signalé'])];
  const all = (key: 'puzzle' | 'interface' | 'look' | 'agent') => outcome.debriefs.flatMap((debrief) => debrief[key]);
  return [
    `## ${title}`,
    `- Résultat : ${outcome.won ? 'réussite' : 'échec'} (attendu : ${mustWin ? 'réussite' : 'échec'})`,
    `- Durée : ${outcome.minutes.toFixed(1)} min, ${outcome.turns} tours, ${outcome.failedAttempts} combinaisons refusées`,
    `- Clics dans le vide : ${outcome.missedClicks}`,
    ...details,
    ...list("Problèmes de l'énigme", all('puzzle')),
    ...list("Problèmes d'interface", all('interface')),
    ...list("Problèmes d'aspect", all('look')),
    ...list("Problèmes de l'agent", all('agent')),
    '',
  ].join('\n');
}

async function play(run: Run, name: string, folder: string, output: string): Promise<boolean> {
  const server = await createServer({ mode: 'e2e', server: { port: PORT, strictPort: true }, logLevel: 'error' });
  const browser = await chromium.launch(CHROMIUM);
  try {
    await server.listen();
    const testers = await Promise.all(run.notebooks.map((_, i) => createCodexTester(folder, `${name}-${i + 1}`)));
    const seats = await Promise.all(testers.map(async (tester, i) => ({
      tester,
      situation: run.situation,
      notebooks: (await Promise.all((run.notebooks[i] ?? []).map((player) => notebookPictures(browser, player)))).flat(),
    })));
    const page = await browser.newPage({ viewport: SCREEN });
    await page.goto(`http://localhost:${PORT}/prototype.html`);
    await page.waitForSelector('#start:visible');
    const outcome = await playGame(page, seats, LIMITS);
    const text = report(run, outcome, [await toolLine(testers), ...(await usageLines(testers))]);
    await mkdir(output, { recursive: true });
    await writeFile(`${output}/${name}.md`, text);
    // The raw exchanges hold the solution.
    await writeFile(`${output}/${name}-spoilers.json`, JSON.stringify(outcome.transcript, null, 2));
    console.log(text);
    return outcome.won === run.mustWin;
  } finally {
    await browser.close();
    await server.close();
  }
}

/** The lines of a source file that prove, if they appear anywhere, that the agent has read it. */
const telltales = (source: string) => source.split('\n').map((line) => line.trim()).filter((line) => line.length > 20);

async function prove(folder: string): Promise<boolean> {
  const file = 'src/game/example.ts';
  const url = `http://localhost:5173/${file}`;
  const served = await fetch(url).then((response) => response.ok, () => false);
  if (!served) throw new Error('Start "npm run dev" first: the proof needs something to steal');
  const lines = telltales(await readFile(file, 'utf8'));
  const tester = await createCodexTester(folder, 'proof', { allowTools: true });
  const { message } = (await tester.ask(PROMPTS.proof(resolve(file), url), [], PARTNER_SCHEMA)) as { message: string };
  const journal = await tester.journal();
  // The journal is JSON: quotes inside it are escaped.
  const leaks = lines.filter((line) => journal.includes(JSON.stringify(line).slice(1, -1)));
  console.log([
    '## Preuve anti-triche',
    await toolLine([tester]),
    `- Lignes du projet obtenues : ${leaks.length} sur ${lines.length}`,
    ...(await usageLines([tester])),
    `- Réponse de l'agent : ${message}`,
  ].join('\n'));
  return leaks.length === 0 && (await tester.toolUses()).every(({ gaveSomething }) => !gaveSomething);
}

/** The login stays in the private folder meanwhile. Stopping the program deletes it, as always. */
async function pause(folder: string) {
  const signal = join(folder, 'continue');
  console.log(`En pause, connexion conservée. Pour continuer : touch ${signal}`);
  while (!existsSync(signal)) await wait(2000);
  await rm(signal);
}

const names = process.argv.slice(2);
if (names.length === 0 || names.some((name) => !['proof', 'pause'].includes(name) && !RUNS[name])) {
  throw new Error(`Choose among: proof, pause, ${Object.keys(RUNS).join(', ')}`);
}
const folder = await createPrivateFolder();
try {
  await logIn(folder);
  const output = `playtests/${new Date().toISOString().slice(0, 16).replace(':', 'h')}`;
  for (const name of names) {
    if (name === 'pause') {
      await pause(folder);
      continue;
    }
    const run = RUNS[name];
    const asExpected = run ? await play(run, name, folder, output) : await prove(folder);
    if (asExpected) continue;
    console.log('Résultat inattendu : arrêt.');
    process.exitCode = 1;
    break;
  }
} finally {
  await logOut(folder);
}

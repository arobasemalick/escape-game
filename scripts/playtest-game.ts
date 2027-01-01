// Blind testers on the real game: agents play it from pictures only.
//   npm run playtest:game                        Codex: one login, then rounds written in the file it names
//   npm run playtest:game -- claude <games...>   Claude: plays these games, three at a time
// A round is a list of games:
//   duo:2        two agents, one notebook each, play every puzzle of place 2: must win
//   solo:5:1     one agent plays puzzle 5 with notebook 1 only: must lose
//   stop         ends, and deletes the login
// Anti-spoiler: only numbers are printed. The exchanges and the remarks are encoded in playtests/.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { chromium, type Browser, type Page } from '@playwright/test';
import { createServer } from 'vite';
import { save, startCampaign } from '../src/game/campaign.ts';
import type { Player } from '../src/game/hold.ts';
import { CHROMIUM } from './chromium.ts';
import { notebookDocument, notebookFonts } from './notebook-html.ts';
import { createClaudeTester } from './playtest/claude.ts';
import { createCodexTester, createPrivateFolder, logIn, logOut } from './playtest/codex.ts';
import { PROMPTS, SCREEN } from './playtest/prompts.ts';
import { playGame, type Limits, type Tester } from './playtest/referee.ts';
import { encodeText, readVault, type Vault } from './vault.ts';

/** Both kinds of testers can play at the same time. */
const PORTS = { codex: 5196, claude: 5194 } as const;
type Kind = keyof typeof PORTS;
const CLAUDE_GAMES_AT_ONCE = 3;
const ATTEMPTS = 10;
const TURNS_PER_PUZZLE = 25;

export interface Game {
  readonly name: string;
  /** Notebook of each tester. The first one holds the mouse. */
  readonly notebooks: readonly Player[];
  /** Numbers of the puzzles to play, from 1. */
  readonly first: number;
  readonly last: number;
}

export function parseGame(word: string, puzzles: Vault['puzzles']): Game {
  const [kind, number, notebook] = word.split(':');
  const wanted = Number(number);
  if (kind === 'duo') {
    const numbers = puzzles.flatMap(({ place }, i) => (place === wanted ? [i + 1] : []));
    const [first, last] = [numbers[0], numbers.at(-1)];
    // As in the game, player 2 takes the mouse in the second place.
    if (first && last) return { name: `duo-${wanted}`, notebooks: wanted === 2 ? [2, 1] : [1, 2], first, last };
  }
  if (kind === 'solo' && puzzles[wanted - 1] && (notebook === '1' || notebook === '2')) {
    return { name: `solo-${wanted}-${notebook}`, notebooks: [Number(notebook) as Player], first: wanted, last: wanted };
  }
  throw new Error(`Cannot read "${word}"`);
}

/** One picture per page, as on a phone. */
export async function secretNotebook(browser: Browser, vault: Vault, player: Player): Promise<Buffer[]> {
  const page = await browser.newPage({ deviceScaleFactor: 2 });
  await page.setContent(notebookDocument(player, 'Carnet', vault.notebooks[player].join(''), (await notebookFonts()) + vault.notebookCss));
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  const pictures: Buffer[] = [];
  for (const section of await page.locator('section').all()) pictures.push(await section.screenshot());
  await page.close();
  return pictures;
}

/** Opens the game just before a puzzle, by restoring a save where the previous one has just been solved. */
export async function openGame(page: Page, address: string, { puzzles }: Vault, first: number) {
  const previous = puzzles[first - 2];
  if (previous) {
    const text = save({ ...startCampaign(puzzles), phase: 'solved', puzzle: first - 2, values: previous.solution });
    await page.addInitScript((saved) => localStorage.setItem('escape-game:manor', saved), text);
  }
  await page.goto(address);
  await page.waitForSelector(previous ? '#resume:visible' : '#start:visible');
  // The last hint gives the solution: without this, any tester could win. The notebooks would give the other half.
  // A new game would start from the first puzzle, not from the one to test.
  await page.addStyleTag({ content: `#open-hints, #notebooks .columns, .corner${previous ? ', #start' : ''} { display: none !important; }` });
}

interface Hired extends Tester {
  cost(): Promise<{ readonly tokens: number; readonly quota: number }>;
  close(): void;
}

async function hire(kind: Kind, folder: string, name: string): Promise<Hired> {
  if (kind === 'claude') {
    const tester = await createClaudeTester(folder, name);
    return { ...tester, cost: () => Promise.resolve({ tokens: tester.tokens(), quota: 0 }) };
  }
  const tester = await createCodexTester(folder, name);
  return {
    ...tester,
    async cost() {
      const last = (await tester.usage())?.last;
      return { tokens: last?.tokens ?? 0, quota: Math.max(0, ...(last?.windows ?? []).map(({ usedPercent }) => usedPercent)) };
    },
    close: () => undefined,
  };
}

async function play(kind: Kind, game: Game, vault: Vault, browser: Browser, folder: string, id: string, output: string) {
  const testers = await Promise.all(game.notebooks.map((_, i) => hire(kind, folder, `${id}-${i + 1}`)));
  const isDuo = testers.length > 1;
  const seats = await Promise.all(testers.map(async (tester, i) => ({
    tester,
    situation: isDuo ? PROMPTS.duo : PROMPTS.solo,
    notebooks: await secretNotebook(browser, vault, game.notebooks[i] ?? 1),
  })));
  const limits: Limits = { attempts: ATTEMPTS, turns: TURNS_PER_PUZZLE * (game.last - game.first + 1), lastPuzzle: game.last, candid: true };
  const page = await browser.newPage({ viewport: SCREEN });
  try {
    await openGame(page, `http://localhost:${PORTS[kind]}`, vault, game.first);
    const outcome = await playGame(page, seats, limits);
    await writeFile(join(output, `${id}.enc`), encodeText(JSON.stringify(outcome, null, 2)));
    const costs = await Promise.all(testers.map((tester) => tester.cost()));
    const tokens = costs.reduce((sum, cost) => sum + cost.tokens, 0);
    const quota = Math.max(...costs.map((cost) => cost.quota));
    const turns = Array.from({ length: game.last - game.first + 1 }, (_, i) => outcome.transcript.filter(({ puzzle }) => puzzle === game.first + i).length);
    const remarks = (['puzzle', 'interface', 'look', 'agent'] as const).map((kind) => outcome.debriefs.flatMap((debrief) => debrief[kind]).length);
    console.log([
      // A game that never reached one of its puzzles proves nothing.
      `${outcome.won === isDuo && !turns.includes(0) ? 'ok    ' : 'REVIEW'} ${game.name}: ${outcome.end}, ${outcome.minutes.toFixed(1)} min`,
      `turns ${turns.join('+')}`, `${outcome.failedAttempts} refused on the last puzzle`, `${outcome.missedClicks} missed clicks`,
      `remarks ${remarks.join('/')}`, `${tokens} tokens`, ...(quota ? [`quota ${quota} %`] : []),
    ].join(', '));
  } finally {
    for (const tester of testers) tester.close();
    await page.close();
  }
}

async function playRound(kind: Kind, request: string, folder: string, round: number, output: string) {
  const vault = await readVault();
  const games = request.split(/\s+/).map((word) => parseGame(word, vault.puzzles));
  await mkdir(output, { recursive: true });
  const server = await createServer({ mode: 'e2e', cacheDir: `node_modules/.vite-playtest-${kind}`, server: { port: PORTS[kind], strictPort: true }, logLevel: 'silent' });
  const browser = await chromium.launch(CHROMIUM);
  try {
    await server.listen();
    await Promise.all(games.map((game) => play(kind, game, vault, browser, folder, `round-${round}-${game.name}`, output)
      // A browser error may quote the page: only its first words are safe.
      .catch((error: unknown) => console.log(`ERROR  ${game.name}: ${error instanceof Error ? error.message.slice(0, 60).split('\n')[0] : 'unknown'}`))));
  } finally {
    await browser.close();
    await server.close();
  }
  console.log(`Round ${round} done`);
}

const outputFolder = (kind: string) => `playtests/${kind}-${new Date().toISOString().slice(0, 16).replace(':', 'h')}`;
const [, program, kind, ...games] = process.argv;
if (program === import.meta.filename && kind === 'claude') {
  const folder = await createPrivateFolder();
  const output = outputFolder('claude');
  try {
    for (let round = 1; games.length > 0; round++) {
      await playRound('claude', games.splice(0, CLAUDE_GAMES_AT_ONCE).join(' '), folder, round, output);
    }
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
} else if (program === import.meta.filename) {
  const folder = await createPrivateFolder();
  try {
    await logIn(folder);
    const signal = join(folder, 'rounds');
    const output = outputFolder('game');
    console.log(`Logged in. Write a round in ${signal}`);
    for (let round = 1; ; round++) {
      while (!existsSync(signal)) await wait(1000);
      await wait(200); // the file may still be being written
      const request = (await readFile(signal, 'utf8')).trim();
      await rm(signal);
      if (request === 'stop') break;
      await playRound('codex', request, folder, round, output).catch((error: unknown) => console.log(`ERROR  round ${round}: ${error instanceof Error ? error.message.slice(0, 60).split('\n')[0] : 'unknown'}`));
    }
  } finally {
    await logOut(folder);
  }
}

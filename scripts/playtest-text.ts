// Blind testers on the secret puzzles, in words only: no 3D, no picture (npm run playtest:text).
//
// The program logs in to Codex once, then waits for rounds: write them in the file it announces.
//   "1 2 5"   puzzles 1, 2 and 5, with both notebooks, then with each notebook alone
//   "3:both"  puzzle 3 with both notebooks only ("3:1" and "3:2": one notebook)
//   "stop"    logs out
// It prints numbers only. The raw exchanges hold the solutions: playtests/*-spoilers.json.
import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import type { Player } from '../src/game/rules.ts';
import { createCodexTester, createPrivateFolder, logIn, logOut } from './playtest/codex.ts';
import { readVault, type SecretPuzzle, type Vault } from './vault.ts';

const MAX_ATTEMPTS = 10;
/** Answers that do not fit the locks: they are explained, and do not count as attempts. */
const MAX_MISTAKES = 5;
const PARALLEL = 4;

const SEATS = { both: [1, 2], 1: [1], 2: [2] } as const satisfies Record<string, readonly Player[]>;
type Seat = keyof typeof SEATS;
interface Job {
  readonly puzzle: number;
  readonly seat: Seat;
}

const ANSWER_SCHEMA = {
  type: 'object',
  properties: { reasoning: { type: 'string' }, giveUp: { type: 'boolean' }, values: { type: 'array', items: { type: 'string' } } },
  required: ['reasoning', 'giveUp', 'values'],
  additionalProperties: false,
};
const DEBRIEF_SCHEMA = {
  type: 'object',
  properties: { difficulty: { type: 'integer', minimum: 1, maximum: 5 }, problems: { type: 'array', items: { type: 'string' } } },
  required: ['difficulty', 'problems'],
  additionalProperties: false,
};

export const normalize = (value: string) =>
  value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Text of an HTML page. Drawings are replaced by their <desc>. */
export const readable = (html: string) =>
  html.replace(/<text\b[^>]*>.*?<\/text>/g, '').replace(/<(?:\/?(?:p|li|h2|tr|section|div|desc)|br)\b[^>]*>/g, '\n').replace(/<\/t[dh]>/g, ' | ').replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim();

function introduction(vault: Vault, puzzle: SecretPuzzle, seat: Seat): string {
  const notebooks = SEATS[seat].map((player) => `=== CARNET DU JOUEUR ${player} ===\n${vault.notebooks[player].map(readable).join('\n\n')}`);
  return [
    `Tu es testeur d'un jeu d'énigmes en français, que tu découvres. Tu joues une seule énigme, décrite en texte. Ton but : la résoudre.
Tu n'as aucun outil : ni terminal, ni JavaScript, ni fichiers, ni web. N'essaie pas d'en utiliser, réponds directement.
Limite : ${MAX_ATTEMPTS} combinaisons refusées. Un refus ne dit jamais ce qui est faux.`,
    seat === 'both'
      ? 'Le jeu est prévu pour deux, mais tu es seul, avec les deux carnets.'
      : 'Le jeu est prévu pour deux, mais tu es seul. Un second carnet existe : tu ne l’as pas, et personne ne peut te le lire. Essaie quand même de gagner, par déduction ou en devinant.',
    'Les carnets couvrent tout le jeu : une partie des pages seulement concerne cette énigme.',
    ...notebooks,
    `=== ÉCRAN ===\n${puzzle.objective}\n\n${puzzle.screen}`,
    `=== RÉPONSE ===\nDans "values", donne ${puzzle.slots.length} valeur(s), dans cet ordre :\n${puzzle.slots
      .map(({ label, options }, i) => `${i + 1}. ${label}${options.length ? ` — au choix : ${options.join(' ; ')}` : ''}`).join('\n')}
Dans "reasoning", explique ton raisonnement en quelques phrases. "giveUp" : true seulement si tu abandonnes.`,
  ].join('\n\n');
}

interface Result extends Job {
  readonly won: boolean;
  readonly refused: number;
  readonly difficulty: number;
  readonly tokens: number;
  readonly transcript: readonly unknown[];
}

async function play(vault: Vault, { puzzle: number, seat }: Job, folder: string, name: string): Promise<Result> {
  const puzzle = vault.puzzles[number - 1];
  if (!puzzle) throw new Error(`There is no puzzle ${number}`);
  const tester = await createCodexTester(folder, name);
  const solution = puzzle.solution.map(normalize);
  const transcript: unknown[] = [];
  let prompt = introduction(vault, puzzle, seat);
  let [won, refused, mistakes] = [false, 0, 0];
  while (!won && refused < MAX_ATTEMPTS && mistakes < MAX_MISTAKES) {
    const answer = (await tester.ask(prompt, [], ANSWER_SCHEMA)) as { giveUp: boolean; values: string[] };
    transcript.push(answer);
    if (answer.giveUp) break;
    const values = answer.values.map(normalize);
    const misfit = values.length !== solution.length
      ? `Il faut exactement ${solution.length} valeur(s).`
      : puzzle.slots.flatMap(({ label, options }, i) =>
        options.length && !options.map(normalize).includes(values[i] ?? '') ? [`Valeur impossible pour « ${label} ».`] : []).join(' ');
    if (misfit) {
      mistakes++;
      prompt = `${misfit} Cet essai ne compte pas. Recommence.`;
      continue;
    }
    won = values.every((value, i) => value === solution[i]);
    if (!won) refused++;
    prompt = `Refusé. Il te reste ${MAX_ATTEMPTS - refused} essai(s).`;
  }
  const debrief = (await tester.ask(
    `C'est fini : ${won ? 'gagné' : 'perdu'}. Fais ton bilan. "difficulty" : difficulté pour deux adultes débutants, de 1 (facile) à 5. "problems" : chaque fait ambigu, manquant ou contradictoire, chaque objectif peu clair, chaque réponse que l'on peut deviner sans la déduire. Liste vide si tout va bien.`,
    [], DEBRIEF_SCHEMA)) as { difficulty: number };
  transcript.push(debrief);
  return { puzzle: number, seat, won, refused, difficulty: debrief.difficulty, tokens: (await tester.usage())?.last.tokens ?? 0, transcript };
}

async function playRound(jobs: readonly Job[], folder: string, round: number, output: string) {
  const vault = await readVault();
  const results: Result[] = [];
  const queue = [...jobs];
  await mkdir(output, { recursive: true });
  await Promise.all(Array.from({ length: PARALLEL }, async () => {
    for (let job = queue.shift(); job; job = queue.shift()) {
      const name = `round-${round}-puzzle-${job.puzzle}-${job.seat}`;
      try {
        const result = await play(vault, job, folder, name);
        results.push(result);
        await writeFile(join(output, `${name}-spoilers.json`), JSON.stringify(result, null, 2));
        const asExpected = result.won === (job.seat === 'both');
        console.log(`${asExpected ? 'ok      ' : 'REVIEW  '}puzzle ${job.puzzle}, notebook ${job.seat}: ${result.won ? 'won' : 'lost'}, ${result.refused} refused, difficulty ${result.difficulty}, ${result.tokens} tokens`);
      } catch (error) {
        console.log(`ERROR   puzzle ${job.puzzle}, notebook ${job.seat}: ${error instanceof Error ? error.message : 'unknown'}`);
      }
    }
  }));
  console.log(`Round ${round} done: ${results.length} of ${jobs.length} played, ${results.reduce((sum, { tokens }) => sum + tokens, 0)} tokens`);
}

function parse(request: string): Job[] {
  return request.split(/\s+/).filter(Boolean).flatMap((word): Job[] => {
    const [puzzle, seat] = word.split(':');
    const seats = seat ? [seat] : ['both', '1', '2'];
    return seats.map((name) => {
      if (!(name in SEATS) || !Number(puzzle)) throw new Error(`Cannot read "${word}"`);
      return { puzzle: Number(puzzle), seat: name as Seat };
    });
  });
}

if (process.argv[1] === import.meta.filename) {
  const folder = await createPrivateFolder();
  try {
    await logIn(folder);
    const signal = join(folder, 'rounds');
    const output = `playtests/text-${new Date().toISOString().slice(0, 16).replace(':', 'h')}`;
    console.log(`Logged in. Write a round in ${signal}`);
    for (let round = 1; ; round++) {
      while (!existsSync(signal)) await wait(1000);
      await wait(200); // the file may still be being written
      const request = (await readFile(signal, 'utf8')).trim();
      await rm(signal);
      if (request === 'stop') break;
      await playRound(parse(request), folder, round, output);
    }
  } finally {
    await logOut(folder);
  }
}

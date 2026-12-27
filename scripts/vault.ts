// The vault holds the secret content of the game: story, puzzles, solutions, notebooks, checks.
//   npm run vault -- open    writes the readable files to vault/open/ (never committed)
//   npm run vault -- save    encodes vault/open/ into vault/*.enc
//   npm run vault -- close   does the same, then deletes vault/open/
// The encoding only prevents reading by accident. It protects nothing.
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { Player } from '../src/game/rules.ts';

const VAULT = join(import.meta.dirname, '../vault');
const OPEN = join(VAULT, 'open');

/** One value the players must set. A path is a list of squares, in one slot. */
export interface Slot {
  readonly label: string;
  /** Accepted values. Empty: free text. */
  readonly options: readonly string[];
}

export interface SecretPuzzle {
  readonly place: 1 | 2 | 3;
  /** From 1 (easy) to 5. */
  readonly difficulty: number;
  /** Both players hold their key to confirm. */
  readonly together: boolean;
  readonly objective: string;
  /** What the screen shows, in words. */
  readonly screen: string;
  readonly slots: readonly Slot[];
  readonly solution: readonly string[];
  /** Direction, then method, then solution. */
  readonly hints: readonly [string, string, string];
}

/** Results of the checks on one puzzle: only numbers and booleans, so that a failing test reveals nothing. */
export interface Check {
  readonly solutions: number;
  readonly matchesSolution: boolean;
  /** Combinations left with the screen and one notebook. */
  readonly alone: Readonly<Record<Player, number>>;
  readonly followsVisibleOrder: boolean;
}

export interface Vault {
  readonly puzzles: readonly SecretPuzzle[];
  readonly checks: readonly Check[];
  /** Pages of a notebook, each a <section> in HTML. The cover is not included. */
  readonly notebooks: Readonly<Record<Player, readonly string[]>>;
  readonly notebookCss: string;
}

async function decodeTo(folder: string) {
  await mkdir(folder, { recursive: true });
  for (const file of (await readdir(VAULT)).filter((name) => name.endsWith('.enc'))) {
    const content = gunzipSync(Buffer.from(await readFile(join(VAULT, file), 'utf8'), 'base64'));
    await writeFile(join(folder, file.slice(0, -'.enc'.length)), content);
  }
}

/** Reads the encoded files. Nothing readable stays on the disk. */
export async function readVault(): Promise<Vault> {
  const folder = await mkdtemp(join(tmpdir(), 'vault-'));
  try {
    await decodeTo(folder);
    return ((await import(/* @vite-ignore */ pathToFileURL(join(folder, 'index.ts')).href)) as { vault: Vault }).vault;
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** Encodes the open files, and removes the encoded files that no longer have a source. */
async function encode() {
  const files = await readdir(OPEN);
  if (!files.includes('index.ts')) throw new Error('vault/open/ is empty: nothing to close');
  for (const old of (await readdir(VAULT)).filter((name) => name.endsWith('.enc'))) await rm(join(VAULT, old));
  for (const file of files) {
    const text = gzipSync(await readFile(join(OPEN, file)), { level: 9 }).toString('base64');
    await writeFile(join(VAULT, `${file}.enc`), `${text.replace(/.{1,120}/g, '$&\n')}`);
  }
}

if (process.argv[1] === import.meta.filename) {
  const command = process.argv[2];
  if (command === 'open') await decodeTo(OPEN);
  else if (command === 'save') await encode();
  else if (command === 'close') {
    await encode();
    await rm(OPEN, { recursive: true });
  } else throw new Error('Choose among: open, save, close');
}

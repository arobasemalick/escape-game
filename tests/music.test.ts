import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { PIECES, nextPiece } from '../src/audio/music.ts';

test('each place starts with its own piece, also after a reload', () => {
  const starts = ([1, 2, 3] as const).map((place) => nextPiece(undefined, place));
  expect(new Set(starts).size).toBe(3);
  expect(starts.every((index) => PIECES[index] !== undefined)).toBe(true);
});

test('every piece is played once before the first one comes back', () => {
  const played = [nextPiece(undefined, 2)];
  while (played.length < PIECES.length) played.push(nextPiece(played.at(-1), 2));
  expect(new Set(played).size).toBe(PIECES.length);
  expect(nextPiece(played.at(-1), 2)).toBe(played[0]);
});

test('every recording exists, is used, and is credited', () => {
  const files = PIECES.map(({ file }) => file);
  const credits = readFileSync('CREDITS.md', 'utf8');
  expect(files.filter((file) => !existsSync(`public/audio/${file}`))).toEqual([]);
  expect(readdirSync('public/audio').filter((file) => !files.includes(file))).toEqual([]);
  expect(files.filter((file) => !credits.includes(file))).toEqual([]);
});

test('the game gives the same source and licence as CREDITS.md', () => {
  const rows = readFileSync('CREDITS.md', 'utf8').split('\n');
  const wrong = PIECES.filter(({ file, source, licenceUrl }) => {
    const row = rows.find((line) => line.includes(file)) ?? '';
    return !row.includes(`(${source})`) || (licenceUrl ? !row.includes(`(${licenceUrl})`) : !row.includes('Performance: public domain'));
  });
  expect(wrong.map(({ file }) => file)).toEqual([]);
});

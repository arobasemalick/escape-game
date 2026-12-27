// Checks the secret content without revealing it: only numbers and booleans are compared,
// and puzzles are named by their number.
import { describe, expect, test } from 'vitest';
import { restore, save, startCampaign, stepCampaign, type CampaignAction } from '../src/game/campaign.ts';
import { HOLD_MS } from '../src/game/hold.ts';
import { readable } from '../scripts/playtest-text.ts';
import { readVault } from '../scripts/vault.ts';

const { puzzles, checks, notebooks } = await readVault();
const MIN_COMBINATIONS = 1000; // from SPEC.md

describe('secret puzzles', () => {
  test('there are 6 to 8 puzzles in 3 places, and every one is checked', () => {
    expect(puzzles.length >= 6 && puzzles.length <= 8).toBe(true);
    expect(checks.length).toBe(puzzles.length);
    const places = puzzles.map(({ place }) => place);
    expect(new Set(places).size).toBe(3);
    expect(places.every((place, i) => place >= (places[i - 1] ?? 1))).toBe(true);
  });

  test('the first puzzle is easy, and the difficulty never drops', () => {
    const levels = puzzles.map(({ difficulty }) => difficulty);
    expect(levels[0]).toBe(1);
    expect(levels.every((level, i) => level >= (levels[i - 1] ?? 1))).toBe(true);
  });

  test('one or two puzzles ask both players to act together', () => {
    expect([1, 2].includes(puzzles.filter(({ together }) => together).length)).toBe(true);
  });

  test('each notebook has a reasonable number of pages', () => {
    for (const player of [1, 2] as const) expect(notebooks[player].length > 0 && notebooks[player].length <= 16).toBe(true);
  });
});

describe.each(puzzles.map((_, i) => i + 1))('puzzle %i', (number) => {
  const puzzle = puzzles[number - 1];
  const check = checks[number - 1];

  test('the solution fits the locks', () => {
    const fits = puzzle?.solution.every((value, i) => {
      const options = puzzle.slots[i]?.options;
      return options !== undefined && (options.length === 0 || options.includes(value));
    });
    expect(fits).toBe(true);
    expect(puzzle?.solution.length === puzzle?.slots.length).toBe(true);
  });

  test('has exactly one solution with both notebooks', () => {
    expect(check?.solutions).toBe(1);
    expect(check?.matchesSolution).toBe(true);
  });

  test('keeps at least 1,000 combinations with a single notebook', () => {
    expect(check?.alone[1]).toBeGreaterThanOrEqual(MIN_COMBINATIONS);
    expect(check?.alone[2]).toBeGreaterThanOrEqual(MIN_COMBINATIONS);
  });

  test('has a solution that follows no visible order', () => {
    expect(check?.followsVisibleOrder).toBe(false);
  });

  test('states its objective, and has three different hints', () => {
    // The space before the colon may be a non-breaking one.
    expect(/^Objectif\s: /.test(puzzle?.objective ?? '')).toBe(true);
    expect(new Set(puzzle?.hints).size).toBe(3);
  });
});

test('the notebooks can be read as plain text', () => {
  expect([...notebooks[1], ...notebooks[2]].every((page) => page.includes('<section') && readable(page).length > 40)).toBe(true);
});

test('the whole game can be finished without any display, even when reloaded before each puzzle', () => {
  let state = startCampaign(puzzles);
  let solved = 0;
  for (const { solution, together } of puzzles) {
    state = restore(puzzles, save(state)) ?? startCampaign(puzzles);
    const confirm: CampaignAction[] = together
      ? [{ type: 'press', player: 1 }, { type: 'press', player: 2 }, { type: 'wait', ms: HOLD_MS }]
      : [{ type: 'confirm' }];
    const actions: CampaignAction[] = [...solution.map((value, slot) => ({ type: 'set', slot, value }) as const), ...confirm];
    for (const action of actions) state = stepCampaign(puzzles, state, action);
    if (state.phase === 'solved') solved++;
    state = stepCampaign(puzzles, state, { type: 'continue' });
  }
  expect(solved).toBe(puzzles.length);
  expect(state.phase === 'finished').toBe(true);
});

import { describe, expect, test } from 'vitest';
import { LIQUEURS, STOPPERS, SYMBOLS, type DialSymbol } from '../src/game/content.ts';
import { EXAMPLE_GAME } from '../src/game/example.ts';
import { solutionOf } from '../src/game/rules.ts';

const content = EXAMPLE_GAME;
const MIN_COMBINATIONS = 1000; // from SPEC.md

function* allCombinations(length: number): Generator<DialSymbol[]> {
  if (length === 0) {
    yield [];
    return;
  }
  for (const rest of allCombinations(length - 1)) for (const symbol of SYMBOLS) yield [...rest, symbol];
}

const countCombinations = (isPossible: (symbols: DialSymbol[]) => boolean) =>
  [...allCombinations(content.service.length)].filter(isPossible).length;

/** What the screen shows: which stopper closes which liqueur. */
const stopperFor = new Map(content.decanters.map(({ liqueur, stopper }) => [liqueur, stopper]));

describe('example game', () => {
  test('every guest, liqueur, stopper and symbol is used without ambiguity', () => {
    const isUnique = (values: readonly string[]) => new Set(values).size === values.length;
    expect(isUnique(content.service.map(({ guest }) => guest))).toBe(true);
    expect(isUnique(content.decanters.map(({ liqueur }) => liqueur))).toBe(true);
    expect(isUnique(content.decanters.map(({ stopper }) => stopper))).toBe(true);
    expect(content.decanters).toHaveLength(LIQUEURS.length);
    expect(Object.keys(content.seals).sort()).toEqual([...STOPPERS].sort());
    expect(Object.values(content.seals).sort()).toEqual([...SYMBOLS].sort());
  });

  test('the solution follows the chain guest, liqueur, stopper, symbol', () => {
    expect(solutionOf(content)).toEqual(['moon', 'star', 'sun', 'fan', 'star']);
  });
});

describe('one notebook is not enough', () => {
  test('with the butler notebook and the screen', () => {
    // Player 1 knows the stopper behind each dial, but not the symbols: only that
    // the same stopper always gives the same symbol, and different ones never do.
    const stoppers = content.service.map(({ liqueur }) => stopperFor.get(liqueur));
    const count = countCombinations((symbols) =>
      symbols.every((a, i) => symbols.every((b, j) => (a === b) === (stoppers[i] === stoppers[j]))),
    );
    expect(count).toBeGreaterThanOrEqual(MIN_COMBINATIONS);
  });

  test('with the glassmaker notebook and the screen', () => {
    // Player 2 knows the symbol of each decanter, but not who drinks what.
    const symbolsOnScreen = new Set(content.decanters.map(({ stopper }) => content.seals[stopper]));
    const count = countCombinations((symbols) => symbols.every((symbol) => symbolsOnScreen.has(symbol)));
    expect(count).toBeGreaterThanOrEqual(MIN_COMBINATIONS);
  });

  test('with both notebooks but without the screen', () => {
    // The guests' liqueurs and the seals are known, but nothing links them.
    const liqueurs = content.service.map(({ liqueur }) => liqueur);
    const count = countCombinations((symbols) =>
      symbols.every((a, i) => symbols.every((b, j) => (a === b) === (liqueurs[i] === liqueurs[j]))),
    );
    expect(count).toBeGreaterThanOrEqual(MIN_COMBINATIONS);
  });
});

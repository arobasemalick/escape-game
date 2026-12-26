import { describe, expect, test } from 'vitest';
import { EXAMPLE_GAME } from '../src/game/example.ts';
import { SYMBOLS, type DialSymbol } from '../src/game/content.ts';
import { HOLD_MS, createGame, solutionOf, step, type GameAction, type GameState } from '../src/game/rules.ts';

const content = EXAMPLE_GAME;

function play(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce((current, action) => step(content, current, action), state);
}

/** Turns every dial one notch at a time, as a player would, until it shows the wanted symbol. */
function setDials(state: GameState, symbols: readonly DialSymbol[]): GameState {
  symbols.forEach((symbol, dial) => {
    for (let i = 0; state.dials[dial] !== symbol; i++) {
      if (i > SYMBOLS.length) throw new Error('A dial never reaches the wanted symbol');
      state = play(state, { type: 'turn', dial, direction: 1 });
    }
  });
  return state;
}

const pressBoth: GameAction[] = [{ type: 'press', player: 1 }, { type: 'press', player: 2 }];
const releaseBoth: GameAction[] = [{ type: 'release', player: 1 }, { type: 'release', player: 2 }];
const wait = (ms: number): GameAction => ({ type: 'wait', ms });

const solved = () => setDials(createGame(content), solutionOf(content));
const wrong = () => play(solved(), { type: 'turn', dial: 0, direction: 1 });

describe('dials', () => {
  test('there is one dial per guest, and the starting position is not the solution', () => {
    expect(createGame(content).dials).toHaveLength(content.service.length);
    expect(createGame(content).dials).not.toEqual(solutionOf(content));
  });

  test('a full turn comes back to the starting symbol, in both directions', () => {
    for (const direction of [1, -1] as const) {
      const turns = SYMBOLS.map((): GameAction => ({ type: 'turn', dial: 2, direction }));
      expect(play(createGame(content), ...turns)).toEqual(createGame(content));
    }
  });

  test('turning a dial back undoes the last turn', () => {
    const state = play(createGame(content), { type: 'turn', dial: 0, direction: 1 }, { type: 'turn', dial: 0, direction: -1 });
    expect(state).toEqual(createGame(content));
  });

  test('turning a dial leaves the others alone and does not modify the previous state', () => {
    const before = createGame(content);
    const after = play(before, { type: 'turn', dial: 1, direction: 1 });
    expect(after.dials.filter((symbol, i) => symbol !== before.dials[i])).toHaveLength(1);
    expect(before).toEqual(createGame(content));
  });

  test('an unknown dial is ignored', () => {
    expect(play(createGame(content), { type: 'turn', dial: 99, direction: 1 })).toEqual(createGame(content));
  });
});

describe('opening the cabinet', () => {
  test('the right symbols and both players holding their key open it', () => {
    expect(play(solved(), ...pressBoth, wait(HOLD_MS)).phase).toBe('open');
  });

  test('the right symbols alone are not enough', () => {
    expect(play(solved(), wait(HOLD_MS * 10)).phase).toBe('locked');
  });

  test.each([1, 2] as const)('player %i alone cannot open it, however long they hold', (player) => {
    expect(play(solved(), { type: 'press', player }, wait(HOLD_MS * 10)).phase).toBe('locked');
  });

  test('players need no precise timing: one can wait for the other', () => {
    const state = play(solved(), { type: 'press', player: 1 }, wait(60_000), { type: 'press', player: 2 });
    expect(state.phase).toBe('locked');
    expect(play(state, wait(HOLD_MS)).phase).toBe('open');
  });

  test('holding works the same in many small steps', () => {
    const frames = Array.from({ length: Math.ceil(HOLD_MS / 16) }, () => wait(16));
    expect(play(solved(), ...pressBoth, ...frames).phase).toBe('open');
  });

  test('releasing a key resets the hold', () => {
    const state = play(
      solved(), ...pressBoth, wait(HOLD_MS - 1),
      { type: 'release', player: 2 }, { type: 'press', player: 2 }, wait(HOLD_MS - 1),
    );
    expect(state.phase).toBe('locked');
    expect(play(state, wait(1)).phase).toBe('open');
  });

  test('turning a dial resets the hold', () => {
    const state = play(
      wrong(), ...pressBoth, wait(HOLD_MS - 1), { type: 'turn', dial: 0, direction: -1 }, wait(HOLD_MS - 1),
    );
    expect(state.phase).toBe('locked');
    expect(state.failedAttempts).toBe(0);
  });

  test('once open, nothing changes any more', () => {
    const open = play(solved(), ...pressBoth, wait(HOLD_MS));
    expect(play(open, { type: 'turn', dial: 0, direction: 1 }, ...releaseBoth, wait(HOLD_MS))).toEqual(open);
  });
});

describe('wrong combinations', () => {
  test('a wrong combination counts one failed attempt and stays locked', () => {
    const state = play(wrong(), ...pressBoth, wait(HOLD_MS));
    expect(state.phase).toBe('locked');
    expect(state.failedAttempts).toBe(1);
  });

  test('both keys must be released before a new attempt', () => {
    let state = play(wrong(), ...pressBoth, wait(HOLD_MS * 10));
    expect(state.failedAttempts).toBe(1);
    state = play(state, { type: 'release', player: 1 }, { type: 'press', player: 1 }, wait(HOLD_MS));
    expect(state.failedAttempts).toBe(1);
    state = play(state, ...releaseBoth, ...pressBoth, wait(HOLD_MS));
    expect(state.failedAttempts).toBe(2);
  });

  test('a failure gives no clue about which dial is wrong', () => {
    const oneWrong = play(wrong(), ...pressBoth, wait(HOLD_MS));
    const allWrong = play(createGame(content), ...pressBoth, wait(HOLD_MS));
    expect({ ...oneWrong, dials: [] }).toEqual({ ...allWrong, dials: [] });
  });

  test('changing any single dial of the solution keeps the cabinet locked', () => {
    for (let dial = 0; dial < content.service.length; dial++) {
      for (let notches = 1; notches < SYMBOLS.length; notches++) {
        const turns = Array.from({ length: notches }, (): GameAction => ({ type: 'turn', dial, direction: 1 }));
        expect(play(solved(), ...turns, ...pressBoth, wait(HOLD_MS)).phase).toBe('locked');
      }
    }
  });
});

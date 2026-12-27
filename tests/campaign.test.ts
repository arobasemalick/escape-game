import { describe, expect, test } from 'vitest';
import {
  changesHands, hintsShown, mouseHolder, restore, save, startCampaign, stepCampaign, type CampaignAction, type CampaignState,
} from '../src/game/campaign.ts';
import { HOLD_MS } from '../src/game/hold.ts';
import { DUMMY_CAMPAIGN as campaign } from './fixtures/dummy-campaign.ts';

const play = (state: CampaignState, ...actions: CampaignAction[]) =>
  actions.reduce((current, action) => stepCampaign(campaign, current, action), state);
const set = (slot: number, value: string): CampaignAction => ({ type: 'set', slot, value });
const confirm: CampaignAction = { type: 'confirm' };
const next: CampaignAction = { type: 'continue' };
const holdBoth: CampaignAction[] = [{ type: 'press', player: 1 }, { type: 'press', player: 2 }, { type: 'wait', ms: HOLD_MS }];
const releaseBoth: CampaignAction[] = [{ type: 'release', player: 1 }, { type: 'release', player: 2 }];

const start = startCampaign(campaign);
const second = play(start, set(0, 'blue'), set(1, 'three'), confirm, next);
const third = play(second, set(0, 'A1 A2'), ...holdBoth, ...releaseBoth, next);

describe('playing a puzzle', () => {
  test('starts on the first puzzle, with the initial values', () => {
    expect(start).toMatchObject({ phase: 'playing', puzzle: 0, values: ['red', undefined], hints: 0, failedAttempts: 0 });
  });

  test('the right values solve it, then the story waits for the players', () => {
    const solved = play(start, set(0, 'blue'), set(1, 'three'), confirm);
    expect(solved).toMatchObject({ phase: 'solved', puzzle: 0 });
    expect(play(solved, next)).toMatchObject({ phase: 'playing', puzzle: 1, values: [undefined] });
  });

  test('wrong values are refused, counted, and kept', () => {
    expect(play(start, set(1, 'three'), confirm)).toMatchObject({ phase: 'playing', values: ['red', 'three'], failedAttempts: 1 });
  });

  test('an incomplete answer is not an attempt', () => {
    expect(play(start, set(0, 'blue'), confirm).failedAttempts).toBe(0);
  });

  test('ignores unknown slots, impossible values, and going on before solving', () => {
    expect(play(start, set(5, 'blue'), set(-1, 'blue'), set(0, 'green'), next)).toEqual(start);
  });

  test('a value can be cleared', () => {
    expect(play(start, set(1, 'two'), { type: 'clear', slot: 1 }).values).toEqual(['red', undefined]);
  });
});

describe('puzzles confirmed together', () => {
  test('a click is not enough, and neither is a single player', () => {
    const ready = play(second, set(0, 'A1 A2'));
    expect(play(ready, confirm)).toEqual(ready);
    expect(play(ready, { type: 'press', player: 1 }, { type: 'wait', ms: HOLD_MS * 3 }).phase).toBe('playing');
  });

  test('both keys held long enough solve it', () => {
    expect(play(second, set(0, 'A1 A2'), ...holdBoth).phase).toBe('solved');
  });

  test('after a refusal, both keys must be released before another attempt', () => {
    const refused = play(second, set(0, 'A1'), ...holdBoth);
    expect(refused).toMatchObject({ failedAttempts: 1, mustRelease: true });
    expect(play(refused, { type: 'wait', ms: HOLD_MS }).failedAttempts).toBe(1);
    expect(play(refused, ...releaseBoth, ...holdBoth).failedAttempts).toBe(2);
  });

  test('holding the keys on an incomplete answer is not an attempt', () => {
    expect(play(second, ...holdBoth)).toMatchObject({ phase: 'playing', failedAttempts: 0, mustRelease: true });
  });

  test('keys do nothing on the other puzzles', () => {
    expect(play(start, set(0, 'blue'), set(1, 'three'), ...holdBoth).phase).toBe('playing');
  });
});

describe('hints', () => {
  const hint: CampaignAction = { type: 'hint' };

  test('come one at a time, three at most', () => {
    expect(hintsShown(campaign, start)).toEqual([]);
    expect(hintsShown(campaign, play(start, hint))).toEqual(['look']);
    expect(hintsShown(campaign, play(start, hint, hint, hint, hint))).toEqual(['look', 'compare', 'blue three']);
  });

  test('start again with each puzzle', () => {
    expect(play(start, hint, set(0, 'blue'), set(1, 'three'), confirm, next).hints).toBe(0);
  });
});

describe('the mouse', () => {
  test('changes hands with each place, and only then', () => {
    expect([start, second, third].map((state) => mouseHolder(campaign, state))).toEqual([1, 1, 2]);
    expect([start, second, third].map((state) => changesHands(campaign, state))).toEqual([false, false, true]);
  });
});

test('the campaign can be finished, and then nothing changes any more', () => {
  const finished = play(third, set(0, 'y'), confirm, next, set(0, 'x'), ...holdBoth, next);
  expect(finished.phase).toBe('finished');
  expect(play(finished, set(0, 'y'), confirm, next, { type: 'hint' })).toEqual(finished);
});

describe('saving', () => {
  test('restores the puzzle, the values, the hints and the attempts', () => {
    const state = play(third, { type: 'hint' }, set(0, 'x'), confirm);
    expect(restore(campaign, save(state))).toEqual(state);
  });

  test('forgets the keys being held', () => {
    const held = play(second, { type: 'press', player: 1 }, { type: 'press', player: 2 }, { type: 'wait', ms: 500 });
    expect(restore(campaign, save(held))).toEqual(second);
  });

  test('restores a solved puzzle and a finished campaign', () => {
    const solved = play(start, set(0, 'blue'), set(1, 'three'), confirm);
    expect(restore(campaign, save(solved))).toEqual(solved);
    const finished = play(third, set(0, 'y'), confirm, next, set(0, 'x'), ...holdBoth, next);
    expect(restore(campaign, save(finished))?.phase).toBe('finished');
  });

  test.each([
    ['nothing', null], ['broken text', '{oops'], ['another type', '42'], ['an empty object', '{}'],
    ['another version', save(start).replace('"version":1', '"version":0')],
    ['a puzzle that does not exist', save(start).replace('"puzzle":0', '"puzzle":9')],
    ['an impossible value', save(start).replace('red', 'green')],
    ['too many values', save(start).replace('"red"', '"red","red"')],
    ['impossible hints', save(start).replace('"hints":0', '"hints":7')],
    ['an unknown phase', save(start).replace('playing', 'cheating')],
  ])('refuses %s', (_name, text) => {
    expect(restore(campaign, text)).toBeUndefined();
  });
});

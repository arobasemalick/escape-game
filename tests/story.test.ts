import { expect, test } from 'vitest';
import { DEMO_STORY } from '../src/game/demo.ts';

test('the demonstration goes through three places, with a puzzle to confirm together', () => {
  const { campaign, puzzles } = DEMO_STORY;
  expect(campaign.map(({ place }) => place)).toEqual([1, 2, 3]);
  expect(campaign.some(({ together }) => together)).toBe(true);
  expect(puzzles).toHaveLength(campaign.length);
  for (const { slots, solution } of campaign) {
    expect(solution.every((value, i) => slots[i]?.options.includes(value))).toBe(true);
    // Otherwise the puzzle would be solved before anyone touches it.
    expect(solution.every((value, i) => slots[i]?.initial === value)).toBe(false);
  }
});

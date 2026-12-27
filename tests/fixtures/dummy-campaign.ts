import type { Campaign } from '../../src/game/campaign.ts';

/** Dummy campaign with every kind of puzzle. It is public and will never be played. */
export const DUMMY_CAMPAIGN: Campaign = [
  {
    place: 1, together: false,
    slots: [{ options: ['red', 'blue'], initial: 'red' }, { options: ['one', 'two', 'three'] }],
    solution: ['blue', 'three'],
    hints: ['look', 'compare', 'blue three'],
  },
  { place: 1, together: true, slots: [{ options: [] }], solution: ['A1 A2'], hints: ['a', 'b', 'c'] },
  { place: 2, together: false, slots: [{ options: ['x', 'y'] }], solution: ['y'], hints: ['d', 'e', 'f'] },
  { place: 3, together: true, slots: [{ options: ['x', 'y'], initial: 'y' }], solution: ['x'], hints: ['g', 'h', 'i'] },
];

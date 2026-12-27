import type { GameContent } from './content.ts';

/** Example game for the prototype. The developer knows its solution; it is not part of the final game. */
export const EXAMPLE_GAME: GameContent = {
  service: [
    { guest: 'countess', liqueur: 'green' },
    { guest: 'colonel', liqueur: 'amber' },
    { guest: 'doctor', liqueur: 'red' },
    { guest: 'iris', liqueur: 'blue' },
    { guest: 'notary', liqueur: 'amber' },
  ],
  // The solution must not follow any order visible on screen: tests/content.test.ts checks it.
  decanters: [
    { liqueur: 'red', stopper: 'ball' },
    { liqueur: 'violet', stopper: 'clover' },
    { liqueur: 'amber', stopper: 'crown' },
    { liqueur: 'clear', stopper: 'cube' },
    { liqueur: 'blue', stopper: 'needle' },
    { liqueur: 'green', stopper: 'pyramid' },
  ],
  seals: {
    ball: 'moon',
    cube: 'wave',
    pyramid: 'feather',
    ring: 'diamond',
    needle: 'chevron',
    clover: 'star',
    crown: 'fan',
    hourglass: 'sun',
  },
};

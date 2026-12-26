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
  decanters: [
    { liqueur: 'green', stopper: 'needle' },
    { liqueur: 'amber', stopper: 'cube' },
    { liqueur: 'red', stopper: 'ball' },
    { liqueur: 'blue', stopper: 'pyramid' },
    { liqueur: 'violet', stopper: 'crown' },
    { liqueur: 'clear', stopper: 'clover' },
  ],
  seals: {
    needle: 'moon',
    cube: 'star',
    ball: 'sun',
    pyramid: 'fan',
    crown: 'wave',
    clover: 'chevron',
    hourglass: 'feather',
    ring: 'diamond',
  },
};

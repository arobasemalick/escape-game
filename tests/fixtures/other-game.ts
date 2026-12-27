import type { GameContent } from '../../src/game/content.ts';

/** Dummy content, different from the example everywhere. It is public and will never be played. */
export const OTHER_GAME: GameContent = {
  service: [
    { guest: 'notary', liqueur: 'clear' },
    { guest: 'iris', liqueur: 'violet' },
    { guest: 'countess', liqueur: 'clear' },
    { guest: 'doctor', liqueur: 'green' },
    { guest: 'colonel', liqueur: 'blue' },
  ],
  decanters: [
    { liqueur: 'violet', stopper: 'ring' },
    { liqueur: 'clear', stopper: 'hourglass' },
    { liqueur: 'blue', stopper: 'ball' },
    { liqueur: 'red', stopper: 'needle' },
    { liqueur: 'green', stopper: 'clover' },
    { liqueur: 'amber', stopper: 'pyramid' },
  ],
  seals: {
    hourglass: 'wave',
    ring: 'chevron',
    clover: 'moon',
    ball: 'feather',
    needle: 'diamond',
    pyramid: 'star',
    cube: 'fan',
    crown: 'sun',
  },
};

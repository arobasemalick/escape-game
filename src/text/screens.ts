// Sentences shared by every place, in French. They must stay neutral: the story itself comes from GameStory.
import type { Player } from '../game/hold.ts';
import { MESSAGES } from './messages.ts';

export const SCREENS = {
  start: 'Commencer',
  newGame: 'Nouvelle partie',
  eraseGame: 'Effacer la partie en cours ?',
  resume: 'Reprendre la partie',
  goOn: 'Continuer',
  enter: 'C’est fait',
  replay: 'Rejouer',
  confirm: 'Valider',
  takeMouse: (player: Player) => `Joueur ${player}, prenez la souris.`,
  mouse: (player: Player) => `Souris : joueur ${player}`,
  answer: {
    ready: '',
    incomplete: 'Il manque encore quelque chose.',
    refused: 'Ce n’est pas la bonne réponse. Reprenez vos carnets.',
  },
  hold: {
    ...MESSAGES.hold,
    ready: 'Votre réponse est prête ? Tenez chacun votre touche, ensemble.',
    release: 'Relâchez les deux touches.',
  },
  hints: {
    open: 'Indices',
    title: 'Indices',
    intro: 'Trois indices, du plus discret au plus bavard. Personne ne compte.',
    names: ['Orientation', 'Méthode', 'Solution'],
    ask: ['Où regarder ?', 'Comment faire ?', 'Voir la solution'],
    close: 'Fermer',
  },
  soundOn: MESSAGES.soundOn,
  soundOff: MESSAGES.soundOff,
  credit: MESSAGES.ending.credit,
} as const;

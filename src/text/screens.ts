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
  notebooks: {
    open: 'Carnets',
    title: 'Vos carnets',
    text: 'Un carnet par joueur, sur son téléphone. Ne prenez que le vôtre, et gardez-le pour vous.',
    scan: 'Scannez ce code avec chaque téléphone.',
    download: 'Ou téléchargez-les ici :',
    ready: 'Nous avons nos carnets',
    close: 'Fermer',
    link: (player: Player) => `Carnet du joueur ${player}`,
    file: (player: Player) => `carnet-joueur-${player}.pdf`,
    qr: 'Code à scanner pour obtenir son carnet sur son téléphone',
  },
  credits: {
    open: 'Crédits',
    title: 'Crédits',
    music: 'Œuvres du domaine public, enregistrements sous licence libre. Seul le volume est ajusté.',
    source: 'Source',
    others: 'Polices : Limelight et Josefin Sans (SIL OFL 1.1). 3D : Three.js (MIT). Décors et bruitages : faits par le code du jeu.',
    close: 'Fermer',
  },
  soundOn: MESSAGES.soundOn,
  soundOff: MESSAGES.soundOff,
  credit: MESSAGES.ending.credit,
} as const;

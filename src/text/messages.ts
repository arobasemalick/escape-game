// Sentences shown to the players during the game, in French.
import type { Liqueur } from '../game/content.ts';
import type { Player } from '../game/rules.ts';
import { LIQUEUR_LABELS } from './labels.ts';

const KEYS: Record<Player, string> = { 1: 'S', 2: 'L' };

export const MESSAGES = {
  back: 'Retour',
  soundOn: 'Son : oui',
  soundOff: 'Son : non',
  decanters: 'Les carafes',
  cabinet: 'Le cabinet à liqueurs',
  liqueur: (liqueur: Liqueur) => `Liqueur ${LIQUEUR_LABELS[liqueur]}`,
  nextSymbol: (dial: number) => `Cadran ${dial}, signe suivant`,
  previousSymbol: (dial: number) => `Cadran ${dial}, signe précédent`,
  keys: KEYS,
  player: (player: Player) => `Joueur ${player}`,
  welcome: {
    title: 'Le fumoir',
    texts: [
      'Monsieur a verrouillé son cabinet à liqueurs, et gardé la combinaison pour lui.',
      'Votre objectif : l’ouvrir. Il faut le bon signe sur chacun de ses cinq cadrans.',
      'Chacun son carnet : on ne le montre pas, on le décrit à voix haute.',
      'Aucun chronomètre. Cliquez sur ce qui vous intrigue.',
    ],
    start: 'Entrer',
  },
  /** What to achieve, never how. Always on screen during the game. */
  objective: 'Objectif : ouvrir le cabinet à liqueurs. Trouvez le bon signe pour chaque cadran.',
  hold: {
    ready: 'Vos signes sont prêts ? Tenez chacun votre touche, ensemble.',
    waitingFor: (player: Player) => `Joueur ${player}, tenez aussi la touche ${KEYS[player]}.`,
    both: 'Ne lâchez rien…',
    release: 'Le cabinet reste clos. Relâchez les deux touches.',
    failed: 'Ce n’est pas la bonne combinaison. Revoyez vos signes.',
  },
  ending: {
    title: 'Le service est servi',
    texts: ['Cinq verres, dans l’ordre du protocole. Le cabinet vous fait enfin confiance.', 'Il est bien le seul.'],
    replay: 'Rejouer',
    credit: 'Musique : Gnossienne nº 1 d’Erik Satie, par La Pianista (CC BY-SA 3.0)',
  },
} as const;

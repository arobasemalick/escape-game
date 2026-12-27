import type { GameStory } from './story.ts';

/** Dummy story, to look at the screens every place shares. It is public, and says nothing about the real game. */
export const DEMO_STORY: GameStory = {
  id: 'demo',
  campaign: [
    {
      place: 1, together: false,
      slots: [{ options: ['rouge', 'vert', 'bleu'], initial: 'rouge' }, { options: ['un', 'deux', 'trois'] }],
      solution: ['bleu', 'trois'],
      hints: ['Ceci est une orientation : elle dit où regarder.', 'Ceci est une méthode : elle dit comment faire.', 'Ceci est la solution : bleu, trois.'],
    },
    {
      place: 2, together: true,
      slots: [{ options: ['nord', 'sud', 'est', 'ouest'] }],
      solution: ['sud'],
      hints: ['Regardez la boussole imaginaire.', 'Cherchez à l’opposé du nord.', 'La solution : sud.'],
    },
    {
      place: 3, together: false,
      slots: [{ options: ['jour', 'nuit'] }],
      solution: ['nuit'],
      hints: ['Regardez par la fenêtre.', 'Il pleut, et il fait sombre.', 'La solution : nuit.'],
    },
  ],
  welcome: {
    title: 'Démonstration',
    texts: [
      'Cette fausse partie sert à juger les écrans communs. Elle ne dit rien du vrai jeu.',
      'Chacun son carnet : on ne le montre pas, on le décrit à voix haute.',
      'Aucun chronomètre.',
    ],
  },
  places: {
    1: { title: 'Premier lieu', texts: ['Quelques lignes d’ambiance, à l’entrée de chaque lieu.'] },
    2: { title: 'Deuxième lieu', texts: ['La porte s’ouvre sur une autre pièce.'] },
    3: { title: 'Troisième lieu', texts: ['La dernière porte. Elle grince, par principe.'] },
  },
  ambiences: { 1: ['rain'], 2: ['fire'], 3: ['wind'], ending: [] },
  puzzles: [
    { objective: 'Objectif : choisir « bleu » et « trois ».', success: { title: 'C’est ouvert', texts: ['Ici, un morceau d’histoire récompense les joueurs.'] } },
    { objective: 'Objectif : choisir « sud », puis tenir ensemble vos touches S et L.', success: { title: 'Ensemble', texts: ['Cette réponse se valide à deux.'] } },
    { objective: 'Objectif : choisir « nuit ».', success: { title: 'Presque fini', texts: ['Une dernière phrase avant la fin.'] } },
  ],
  ending: { title: 'Fin de la démonstration', texts: ['La vraie fin sera plus longue.', 'Et mieux écrite, espérons-le.'] },
};

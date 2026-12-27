// Sentences shown to the players during the game, in French.
import type { Liqueur } from '../game/content.ts';
import { LIQUEUR_LABELS } from './labels.ts';

export const MESSAGES = {
  back: 'Retour',
  decanters: 'Les carafes',
  cabinet: 'Le cabinet à liqueurs',
  liqueur: (liqueur: Liqueur) => `Liqueur ${LIQUEUR_LABELS[liqueur]}`,
  nextSymbol: (dial: number) => `Cadran ${dial}, signe suivant`,
  previousSymbol: (dial: number) => `Cadran ${dial}, signe précédent`,
} as const;

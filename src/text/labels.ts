// Names shown to the players, in French. The code only uses the English identifiers.
import type { DialSymbol, Guest, Liqueur, Stopper } from '../game/content.ts';

export const GUEST_LABELS: Record<Guest, string> = {
  countess: 'La Comtesse',
  colonel: 'Le Colonel',
  doctor: 'Le Docteur',
  iris: 'Mademoiselle Iris',
  notary: 'Le Notaire',
};

/** Feminine adjectives: they always follow "liqueur". */
export const LIQUEUR_LABELS: Record<Liqueur, string> = {
  green: 'verte',
  amber: 'ambrée',
  red: 'rouge',
  blue: 'bleue',
  violet: 'violette',
  clear: 'incolore',
};

export const STOPPER_LABELS: Record<Stopper, string> = {
  ball: 'Boule',
  cube: 'Cube',
  pyramid: 'Pyramide',
  ring: 'Anneau',
  needle: 'Aiguille',
  clover: 'Trèfle',
  crown: 'Couronne',
  hourglass: 'Sablier',
};

export const SYMBOL_LABELS: Record<DialSymbol, string> = {
  moon: 'Lune',
  star: 'Étoile',
  sun: 'Soleil',
  fan: 'Éventail',
  wave: 'Vague',
  chevron: 'Chevron',
  feather: 'Plume',
  diamond: 'Losange',
};

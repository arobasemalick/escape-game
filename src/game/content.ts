// Vocabulary of the puzzle, and the shape of a game's content.
// Rules (rules.ts) never change; content does. Two games can share the same rules.

/** Symbols on the dials, in the order they appear when turning. */
export const SYMBOLS = ['moon', 'star', 'sun', 'fan', 'wave', 'chevron', 'feather', 'diamond'] as const;
export const STOPPERS = ['ball', 'cube', 'pyramid', 'ring', 'needle', 'clover', 'crown', 'hourglass'] as const;
export const LIQUEURS = ['green', 'amber', 'red', 'blue', 'violet', 'clear'] as const;
export const GUESTS = ['countess', 'colonel', 'doctor', 'iris', 'notary'] as const;

export type DialSymbol = (typeof SYMBOLS)[number];
export type Stopper = (typeof STOPPERS)[number];
export type Liqueur = (typeof LIQUEURS)[number];
export type Guest = (typeof GUESTS)[number];

export interface GameContent {
  /** Butler's notebook (player 1): who drinks what, in the order they are served. */
  readonly service: readonly { readonly guest: Guest; readonly liqueur: Liqueur }[];
  /** On screen: the decanters, from left to right. */
  readonly decanters: readonly { readonly liqueur: Liqueur; readonly stopper: Stopper }[];
  /** Glassmaker's notebook (player 2): the symbol engraved for each stopper. */
  readonly seals: Readonly<Record<Stopper, DialSymbol>>;
}

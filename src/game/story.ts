// What a whole game is made of: its puzzles, and the texts around them. Types only.
import type { Campaign } from './campaign.ts';

export interface Card {
  readonly title: string;
  readonly texts: readonly string[];
}

/** Background noises. */
export type Ambience = 'rain' | 'wind' | 'fire';

export interface GameStory {
  /** Saves are kept apart for each story. */
  readonly id: string;
  readonly campaign: Campaign;
  readonly welcome: Card;
  /** Shown when entering each place. */
  readonly places: Readonly<Record<1 | 2 | 3, Card>>;
  /** Background noises of each place, then those heard once the last puzzle is solved. */
  readonly ambiences: Readonly<Record<1 | 2 | 3 | 'ending', readonly Ambience[]>>;
  /** For each puzzle: what to achieve, then what solving it gives. */
  readonly puzzles: readonly { readonly objective: string; readonly success: Card }[];
  readonly ending: Card;
}

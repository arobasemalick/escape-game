import type { GameContent } from './content.ts';
import { EXAMPLE_GAME } from './example.ts';

/** The content being played. Tests replace this file to check that nothing depends on the example. */
export const GAME: GameContent = EXAMPLE_GAME;

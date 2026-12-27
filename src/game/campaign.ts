// The whole game: a series of puzzles, whatever they are about. Pure logic: no 3D, no page, no clock.
//
// This file must stay neutral. What the puzzles contain comes from the vault, never from here.
import { NO_HOLD, isHeldLongEnough, refuseHold, stepHold, type Hold, type HoldAction, type Player } from './hold.ts';

/** One value the players must set. */
export interface Slot {
  /** Accepted values. Empty: free text. */
  readonly options: readonly string[];
  /** Value at the beginning. Without it, the slot is empty and the players must fill it. */
  readonly initial?: string;
}

export interface Puzzle {
  readonly place: 1 | 2 | 3;
  /** Both players hold their key to confirm. */
  readonly together: boolean;
  readonly slots: readonly Slot[];
  readonly solution: readonly string[];
  /** Direction, then method, then solution. */
  readonly hints: readonly [string, string, string];
}

export type Campaign = readonly Puzzle[];

export interface CampaignState extends Hold {
  /** "solved": the story shows what the puzzle gave, until the players go on. */
  readonly phase: 'playing' | 'solved' | 'finished';
  /** Index of the current puzzle. The last one, once the game is finished. */
  readonly puzzle: number;
  readonly values: readonly (string | undefined)[];
  /** Number of hints already shown for this puzzle. */
  readonly hints: number;
  /** Refused answers on this puzzle. */
  readonly failedAttempts: number;
}

export type CampaignAction =
  | { readonly type: 'set'; readonly slot: number; readonly value: string }
  | { readonly type: 'clear'; readonly slot: number }
  | { readonly type: 'confirm' }
  | { readonly type: 'hint' }
  | { readonly type: 'continue' }
  | HoldAction;

function beginPuzzle(campaign: Campaign, puzzle: number): CampaignState {
  const values = (campaign[puzzle]?.slots ?? []).map(({ initial }) => initial);
  return { ...NO_HOLD, phase: 'playing', puzzle, values, hints: 0, failedAttempts: 0 };
}

export const startCampaign = (campaign: Campaign) => beginPuzzle(campaign, 0);

const accepts = ({ options }: Slot, value: string) => options.length === 0 || options.includes(value);

export function stepCampaign(campaign: Campaign, state: CampaignState, action: CampaignAction): CampaignState {
  const puzzle = campaign[state.puzzle];
  if (!puzzle || state.phase === 'finished') return state;
  if (state.phase === 'solved') {
    if (action.type !== 'continue') return state;
    const next = state.puzzle + 1;
    return next < campaign.length ? beginPuzzle(campaign, next) : { ...state, ...NO_HOLD, phase: 'finished' };
  }
  switch (action.type) {
    case 'set': {
      const slot = puzzle.slots[action.slot];
      return slot && accepts(slot, action.value) ? changeValue(state, action.slot, action.value) : state;
    }
    case 'clear':
      return puzzle.slots[action.slot] ? changeValue(state, action.slot, undefined) : state;
    case 'confirm':
      return puzzle.together ? state : answer(puzzle, state);
    case 'hint':
      return { ...state, hints: Math.min(state.hints + 1, puzzle.hints.length) };
    case 'continue':
      return state;
    default: {
      if (!puzzle.together) return state;
      const held = stepHold(state, action);
      return isHeldLongEnough(held) ? answer(puzzle, held) : held;
    }
  }
}

/** Changing a value starts the hold again: nobody confirms an answer that has just moved. */
const changeValue = (state: CampaignState, slot: number, value: string | undefined): CampaignState =>
  ({ ...state, values: state.values.with(slot, value), heldMs: 0 });

function answer(puzzle: Puzzle, state: CampaignState): CampaignState {
  // An incomplete answer is an oversight, not an attempt.
  if (state.values.includes(undefined)) return puzzle.together ? refuseHold(state) : state;
  if (state.values.every((value, i) => value === puzzle.solution[i])) return { ...state, ...NO_HOLD, phase: 'solved' };
  const refused = { ...state, failedAttempts: state.failedAttempts + 1 };
  return puzzle.together ? refuseHold(refused) : refused;
}

export const hintsShown = (campaign: Campaign, { puzzle, hints }: CampaignState) => (campaign[puzzle]?.hints ?? []).slice(0, hints);

/** The mouse changes hands with each place. */
export const mouseHolder = (campaign: Campaign, { puzzle }: CampaignState): Player => (campaign[puzzle]?.place === 2 ? 2 : 1);

/** True on the first puzzle of a new place: the game must then announce who takes the mouse. */
export const changesHands = (campaign: Campaign, { puzzle }: CampaignState) =>
  puzzle > 0 && campaign[puzzle]?.place !== campaign[puzzle - 1]?.place;

/** To change whenever older saves can no longer be read. */
const SAVE_VERSION = 1;

/** The keys being held are not saved: nobody holds them after a reload. */
export function save({ phase, puzzle, values, hints, failedAttempts }: CampaignState): string {
  return JSON.stringify({ version: SAVE_VERSION, phase, puzzle, values, hints, failedAttempts });
}

const isCount = (value: unknown, max = Number.MAX_SAFE_INTEGER): value is number =>
  Number.isInteger(value) && (value as number) >= 0 && (value as number) <= max;

/** Returns nothing if the save is damaged, or does not fit this campaign: the game then starts again. */
export function restore(campaign: Campaign, text: string | null): CampaignState | undefined {
  let data: unknown;
  try {
    data = JSON.parse(text ?? 'null');
  } catch {
    return undefined;
  }
  if (typeof data !== 'object' || data === null) return undefined;
  const { version, phase, puzzle: index, values, hints, failedAttempts } = data as Record<string, unknown>;
  if (version !== SAVE_VERSION || (phase !== 'playing' && phase !== 'solved' && phase !== 'finished')) return undefined;
  if (!isCount(index, campaign.length - 1) || !isCount(failedAttempts)) return undefined;
  const puzzle = campaign[index];
  if (!puzzle || !isCount(hints, puzzle.hints.length)) return undefined;
  if (!Array.isArray(values) || values.length !== puzzle.slots.length) return undefined;
  // JSON writes an empty slot as null.
  const restored = values.map((value: unknown) => value ?? undefined);
  const fits = (value: unknown, i: number): value is string | undefined => {
    const slot = puzzle.slots[i];
    return value === undefined || (typeof value === 'string' && slot !== undefined && accepts(slot, value));
  };
  if (!restored.every(fits)) return undefined;
  return { ...NO_HOLD, phase, puzzle: index, values: restored, hints, failedAttempts };
}

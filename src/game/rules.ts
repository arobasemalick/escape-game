// Rules of the liqueur cabinet. Pure logic: no 3D, no page, no clock.
//
// step() receives the current state and an action, and returns the next state without
// modifying the previous one. The 3D scene will only display the state and send actions,
// which is why a test can finish the game without any display.
import { SYMBOLS, type DialSymbol, type GameContent } from './content.ts';

/** How long both players must hold their key together. */
export const HOLD_MS = 2000;

export type Player = 1 | 2;

export interface GameState {
  readonly phase: 'locked' | 'open';
  /** Symbol shown by each dial, from left to right. */
  readonly dials: readonly DialSymbol[];
  /** Players currently holding their key. */
  readonly holding: Readonly<Record<Player, boolean>>;
  /** Time spent with both keys held. */
  readonly heldMs: number;
  /** After a failure, true until both keys are released. */
  readonly mustRelease: boolean;
  readonly failedAttempts: number;
}

export type GameAction =
  | { readonly type: 'turn'; readonly dial: number; readonly direction: 1 | -1 }
  | { readonly type: 'press'; readonly player: Player }
  | { readonly type: 'release'; readonly player: Player }
  /** Time goes by. The caller measures it, so tests do not have to wait for real. */
  | { readonly type: 'wait'; readonly ms: number };

export function createGame(content: GameContent): GameState {
  return {
    phase: 'locked',
    // The last symbol everywhere: a neutral position that gives nothing away.
    dials: content.service.map(() => SYMBOLS[SYMBOLS.length - 1] ?? SYMBOLS[0]),
    holding: { 1: false, 2: false },
    heldMs: 0,
    mustRelease: false,
    failedAttempts: 0,
  };
}

/** Guest → liqueur → stopper → symbol, for each dial. */
export function solutionOf(content: GameContent): DialSymbol[] {
  return content.service.map(({ liqueur }) => {
    const decanter = content.decanters.find((candidate) => candidate.liqueur === liqueur);
    // The message must not say which liqueur: it could reveal hidden content.
    if (!decanter) throw new Error('Invalid game content: a served liqueur has no decanter');
    return content.seals[decanter.stopper];
  });
}

export function step(content: GameContent, state: GameState, action: GameAction): GameState {
  if (state.phase === 'open') return state;
  switch (action.type) {
    case 'turn':
      return turnDial(state, action.dial, action.direction);
    case 'press':
      return { ...state, holding: { ...state.holding, [action.player]: true } };
    case 'release': {
      const holding = { ...state.holding, [action.player]: false };
      return { ...state, holding, heldMs: 0, mustRelease: state.mustRelease && (holding[1] || holding[2]) };
    }
    case 'wait':
      return hold(content, state, action.ms);
  }
}

function turnDial(state: GameState, dial: number, direction: 1 | -1): GameState {
  const current = state.dials[dial];
  if (current === undefined) return state;
  const next = SYMBOLS[(SYMBOLS.indexOf(current) + direction + SYMBOLS.length) % SYMBOLS.length] ?? current;
  return { ...state, dials: state.dials.with(dial, next), heldMs: 0 };
}

function hold(content: GameContent, state: GameState, ms: number): GameState {
  if (!state.holding[1] || !state.holding[2] || state.mustRelease) return state;
  const heldMs = state.heldMs + ms;
  if (heldMs < HOLD_MS) return { ...state, heldMs };
  const solution = solutionOf(content);
  if (state.dials.every((symbol, i) => symbol === solution[i])) return { ...state, phase: 'open', heldMs: HOLD_MS };
  return { ...state, heldMs: 0, mustRelease: true, failedAttempts: state.failedAttempts + 1 };
}

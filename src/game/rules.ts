// Rules of the liqueur cabinet. Pure logic: no 3D, no page, no clock.
//
// step() receives the current state and an action, and returns the next state without
// modifying the previous one. The 3D scene will only display the state and send actions,
// which is why a test can finish the game without any display.
import { SYMBOLS, type DialSymbol, type GameContent } from './content.ts';
import { NO_HOLD, isHeldLongEnough, refuseHold, stepHold, type Hold, type HoldAction } from './hold.ts';

export { HOLD_MS, type Player } from './hold.ts';

export interface GameState extends Hold {
  readonly phase: 'locked' | 'open';
  /** Symbol shown by each dial, from left to right. */
  readonly dials: readonly DialSymbol[];
  readonly failedAttempts: number;
}

export type GameAction =
  | { readonly type: 'turn'; readonly dial: number; readonly direction: 1 | -1 }
  | HoldAction;

export function createGame(content: GameContent): GameState {
  return {
    ...NO_HOLD,
    phase: 'locked',
    // The last symbol everywhere: a neutral position that gives nothing away.
    dials: content.service.map(() => SYMBOLS[SYMBOLS.length - 1] ?? SYMBOLS[0]),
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
  if (action.type === 'turn') return turnDial(state, action.dial, action.direction);
  const held = stepHold(state, action);
  return isHeldLongEnough(held) ? confirm(content, held) : held;
}

function turnDial(state: GameState, dial: number, direction: 1 | -1): GameState {
  const current = state.dials[dial];
  if (current === undefined) return state;
  const next = SYMBOLS[(SYMBOLS.indexOf(current) + direction + SYMBOLS.length) % SYMBOLS.length] ?? current;
  return { ...state, dials: state.dials.with(dial, next), heldMs: 0 };
}

function confirm(content: GameContent, state: GameState): GameState {
  const solution = solutionOf(content);
  if (state.dials.every((symbol, i) => symbol === solution[i])) return { ...state, phase: 'open' };
  return refuseHold({ ...state, failedAttempts: state.failedAttempts + 1 });
}

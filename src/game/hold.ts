// Confirming together: both players hold their key at the same time. Pure logic, no clock.

/** How long both players must hold their key together. */
export const HOLD_MS = 2000;

export type Player = 1 | 2;

export interface Hold {
  /** Players currently holding their key. */
  readonly holding: Readonly<Record<Player, boolean>>;
  /** Time spent with both keys held. */
  readonly heldMs: number;
  /** After a failure, true until both keys are released. */
  readonly mustRelease: boolean;
}

export type HoldAction =
  | { readonly type: 'press'; readonly player: Player }
  | { readonly type: 'release'; readonly player: Player }
  /** Time goes by. The caller measures it, so tests do not have to wait for real. */
  | { readonly type: 'wait'; readonly ms: number };

export const NO_HOLD: Hold = { holding: { 1: false, 2: false }, heldMs: 0, mustRelease: false };

export const isHeldLongEnough = ({ heldMs }: Hold) => heldMs >= HOLD_MS;

/** After a refusal: attempts must not follow one another while the keys stay down. */
export const refuseHold = <T extends Hold>(state: T): T => ({ ...state, heldMs: 0, mustRelease: true });

export function stepHold<T extends Hold>(state: T, action: HoldAction): T {
  switch (action.type) {
    case 'press':
      return { ...state, holding: { ...state.holding, [action.player]: true } };
    case 'release': {
      const holding = { ...state.holding, [action.player]: false };
      return { ...state, holding, heldMs: 0, mustRelease: state.mustRelease && (holding[1] || holding[2]) };
    }
    case 'wait':
      if (!state.holding[1] || !state.holding[2] || state.mustRelease) return state;
      return { ...state, heldMs: Math.min(state.heldMs + action.ms, HOLD_MS) };
  }
}

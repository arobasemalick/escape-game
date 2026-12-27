// The badges and the gauge shown when both players must hold their key together.
import { HOLD_MS, type Hold, type Player } from '../game/hold.ts';
import { MESSAGES } from '../text/messages.ts';

export interface HoldMessages {
  readonly ready: string;
  readonly waitingFor: (player: Player) => string;
  readonly both: string;
  readonly release: string;
}

function holdMessage({ holding, mustRelease }: Hold, messages: HoldMessages, note?: string): string {
  if (mustRelease) return messages.release;
  if (holding[1] && holding[2]) return messages.both;
  if (holding[1]) return messages.waitingFor(2);
  if (holding[2]) return messages.waitingFor(1);
  return note ?? messages.ready;
}

const keyBadge = (player: Player) =>
  `<div class="key" data-player="${player}"><span>${MESSAGES.player(player)}</span><kbd>${MESSAGES.keys[player]}</kbd></div>`;

/** Fills an element, and returns the function that keeps it up to date. */
export function createHoldBar(root: HTMLElement, messages: HoldMessages) {
  root.innerHTML = `${keyBadge(1)}<div class="gauge"></div>${keyBadge(2)}<p role="status"></p>`;
  /** "note" replaces the usual sentence while no key is held: why the last attempt failed. */
  return (state: Hold, note?: string) => {
    for (const player of [1, 2] as const) {
      root.querySelector(`[data-player="${player}"]`)?.toggleAttribute('data-held', state.holding[player]);
    }
    root.querySelector<HTMLElement>('.gauge')?.style.setProperty('--progress', String(state.heldMs / HOLD_MS));
    const message = root.querySelector('p');
    const text = holdMessage(state, messages, note);
    // Rewriting the same text sixty times per second would disturb screen readers.
    if (message && message.textContent !== text) message.textContent = text;
  };
}

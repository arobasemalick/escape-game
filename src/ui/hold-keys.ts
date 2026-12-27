// The key each player holds: S for player 1, L for player 2.
import type { Player } from '../game/hold.ts';

/** Position on the keyboard, not the printed letter: it is the same on AZERTY and QWERTY. */
const KEYS: Partial<Record<string, Player>> = { KeyS: 1, KeyL: 2 };

interface HoldKeysOptions {
  /** Keys only count when an answer can be confirmed together. */
  readonly isActive: () => boolean;
  readonly onPress: (player: Player) => void;
  readonly onRelease: (player: Player) => void;
}

export function createHoldKeys({ isActive, onPress, onRelease }: HoldKeysOptions) {
  const held = new Set<Player>();

  const release = (player: Player) => {
    if (held.delete(player)) onRelease(player);
  };
  const releaseAll = () => [...held].forEach(release);

  window.addEventListener('keydown', (event) => {
    const player = KEYS[event.code];
    // A held key repeats itself, and Ctrl+S is meant for the browser.
    if (!player || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (!isActive() || held.has(player)) return;
    held.add(player);
    onPress(player);
  });
  window.addEventListener('keyup', (event) => {
    const player = KEYS[event.code];
    if (player) release(player);
  });
  // Without focus, the page never learns that a key was released.
  window.addEventListener('blur', releaseAll);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) releaseAll();
  });

  return { releaseAll };
}

// Panels drawn over the 3D scene: welcome, held keys, ending. It only displays the state of the game.
import { HOLD_MS, type GameState, type Player } from '../game/rules.ts';
import { MESSAGES } from '../text/messages.ts';

function holdMessage({ holding, mustRelease }: GameState, justFailed: boolean): string {
  if (mustRelease) return MESSAGES.hold.release;
  if (holding[1] && holding[2]) return MESSAGES.hold.both;
  if (holding[1]) return MESSAGES.hold.waitingFor(2);
  if (holding[2]) return MESSAGES.hold.waitingFor(1);
  return justFailed ? MESSAGES.hold.failed : MESSAGES.hold.ready;
}

const paragraphs = (texts: readonly string[]) => texts.map((text) => `<p>${text}</p>`).join('');
const keyBadge = (player: Player) =>
  `<div class="key" data-player="${player}"><span>${MESSAGES.player(player)}</span><kbd>${MESSAGES.keys[player]}</kbd></div>`;

export function createHud(root: HTMLElement, actions: { readonly onStart: () => void; readonly onReplay: () => void }) {
  root.innerHTML = `
    <section id="welcome" hidden>
      <div class="panel">
        <h1>${MESSAGES.welcome.title}</h1>
        ${paragraphs(MESSAGES.welcome.texts)}
        <button id="start" type="button">${MESSAGES.welcome.start}</button>
      </div>
    </section>
    <p id="objective" hidden>${MESSAGES.objective}</p>
    <section id="hold" hidden>
      ${keyBadge(1)}
      <div class="gauge"></div>
      ${keyBadge(2)}
      <p role="status"></p>
    </section>
    <section id="ending" class="panel" hidden>
      <h1>${MESSAGES.ending.title}</h1>
      ${paragraphs(MESSAGES.ending.texts)}
      <button id="replay" type="button">${MESSAGES.ending.replay}</button>
      <p class="credit">${MESSAGES.ending.credit}</p>
    </section>`;

  const find = <T extends HTMLElement>(selector: string): T => {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing panel element: ${selector}`);
    return element;
  };
  const [welcome, hold, ending] = [find('#welcome'), find('#hold'), find('#ending')];
  const objective = find('#objective');
  const [gauge, message] = [find('.gauge'), find('#hold p')];
  const badges = { 1: find('[data-player="1"]'), 2: find('[data-player="2"]') };
  const start = find<HTMLButtonElement>('#start');
  start.addEventListener('click', () => {
    welcome.hidden = true;
    actions.onStart();
  });
  find('#replay').addEventListener('click', actions.onReplay);

  return {
    showWelcome() {
      welcome.hidden = false;
      start.focus();
    },
    showObjective(visible: boolean) {
      objective.hidden = !visible;
    },
    showHold(visible: boolean) {
      hold.hidden = !visible;
    },
    showEnding() {
      ending.hidden = false;
    },
    /** "justFailed" keeps the refusal on screen until the players change something. */
    update(state: GameState, justFailed: boolean) {
      for (const player of [1, 2] as const) badges[player].toggleAttribute('data-held', state.holding[player]);
      gauge.style.setProperty('--progress', String(state.heldMs / HOLD_MS));
      const text = holdMessage(state, justFailed);
      // Rewriting the same text sixty times per second would disturb screen readers.
      if (message.textContent !== text) message.textContent = text;
    },
  };
}

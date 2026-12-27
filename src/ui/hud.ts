// Panels drawn over the 3D scene: welcome, held keys, ending. It only displays the state of the game.
import type { GameState } from '../game/rules.ts';
import { MESSAGES } from '../text/messages.ts';
import { createHoldBar } from './hold-bar.ts';

const paragraphs = (texts: readonly string[]) => texts.map((text) => `<p>${text}</p>`).join('');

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
    <section id="hold" hidden></section>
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
  const updateHold = createHoldBar(hold, MESSAGES.hold);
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
      updateHold(state, justFailed ? MESSAGES.hold.failed : undefined);
    },
  };
}

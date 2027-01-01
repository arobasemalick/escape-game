// The screens every place shares: welcome, cards, objective, answer bar, hints. It only displays, and reports clicks.
import notebooksQr from 'virtual:notebooks-qr';
import { PIECES } from '../audio/music.ts';
import type { Hold, Player } from '../game/hold.ts';
import type { Card } from '../game/story.ts';
import { SCREENS } from '../text/screens.ts';
import { createHoldBar } from './hold-bar.ts';

export interface ScreenActions {
  readonly onStart: () => void;
  readonly onResume: () => void;
  readonly onConfirm: () => void;
  readonly onHint: () => void;
  /** Hints opened or closed. */
  readonly onHintsToggled: () => void;
  readonly onSound: () => void;
}

export type AnswerStatus = keyof typeof SCREENS.answer;

/** Opens in another tab: the game stays where it is. */
const link = (url: string, text: string) => `<a href="${url}" target="_blank" rel="noopener">${text}</a>`;

/** Each player takes their own notebook. "npm run build:site" makes the files; the covers reveal nothing. */
const notebookLink = (player: Player) =>
  `<a href="notebooks/game-player-${player}.pdf" download="${SCREENS.notebooks.file(player)}">${SCREENS.notebooks.link(player)}</a>`;

const credits = PIECES.map(({ title, performer, licence, licenceUrl, source }) =>
  `<li><strong>${title}</strong> ${performer}, ${licenceUrl ? link(licenceUrl, licence) : licence}, ${link(source, SCREENS.credits.source)}</li>`).join('');

const button = (id: string, text = '') => `<button id="${id}" type="button">${text}</button>`;

export function createScreens(root: HTMLElement, actions: ScreenActions) {
  root.innerHTML = `
    <header id="objective" hidden><p id="goal"></p><p id="mouse"></p></header>
    <section id="answer" hidden>${button('confirm', SCREENS.confirm)}<p role="status"></p></section>
    <section id="together" class="hold" hidden></section>
    <nav id="tools" hidden>${button('open-hints', SCREENS.hints.open)}${button('sound', SCREENS.soundOn)}</nav>
    <section id="hints" class="veil" role="dialog" aria-labelledby="hints-title" hidden>
      <div class="panel">
        <h1 id="hints-title">${SCREENS.hints.title}</h1>
        <p>${SCREENS.hints.intro}</p>
        <ol></ol>
        <div class="buttons">${button('next-hint')}${button('close-hints', SCREENS.hints.close)}</div>
      </div>
    </section>
    <section id="welcome" class="veil" hidden>
      <div class="panel">
        <h1></h1><div class="texts"></div>
        <div class="buttons">${button('resume', SCREENS.resume)}${button('start')}</div>
      </div>
      <nav class="corner">${button('open-notebooks', SCREENS.notebooks.open)}${button('open-credits', SCREENS.credits.open)}</nav>
    </section>
    <section id="notebooks" class="veil" role="dialog" aria-labelledby="notebooks-title" hidden>
      <div class="panel">
        <h1 id="notebooks-title">${SCREENS.notebooks.title}</h1>
        <p>${SCREENS.notebooks.text}</p>
        <div class="columns">
          <figure role="img" aria-label="${SCREENS.notebooks.qr}">${notebooksQr}</figure>
          <div><p>${SCREENS.notebooks.scan}</p><p>${SCREENS.notebooks.download}</p>${notebookLink(1)}${notebookLink(2)}</div>
        </div>
        ${button('close-notebooks')}
      </div>
    </section>
    <section id="credits" class="veil" role="dialog" aria-labelledby="credits-title" hidden>
      <div class="panel">
        <h1 id="credits-title">${SCREENS.credits.title}</h1>
        <p>${SCREENS.credits.music}</p>
        <ul>${credits}</ul>
        <p>${SCREENS.credits.others}</p>
        ${button('close-credits', SCREENS.credits.close)}
      </div>
    </section>
    <section id="card" class="veil" role="dialog" aria-labelledby="card-title" hidden>
      <div class="panel"><h1 id="card-title"></h1><div class="texts"></div><button type="button"></button></div>
    </section>`;

  const find = <T extends HTMLElement = HTMLElement>(selector: string): T => {
    const element = root.querySelector<T>(selector);
    if (!element) throw new Error(`Missing screen element: ${selector}`);
    return element;
  };
  const [objective, answer, together, tools] = [find('#objective'), find('#answer'), find('#together'), find('#tools')];
  const [hints, welcome, card, notebooks] = [find('#hints'), find('#welcome'), find('#card'), find('#notebooks')];
  const [start, resume, nextHint] = [find('#start'), find('#resume'), find('#next-hint')];
  const cardButton = find('#card button');
  const updateHold = createHoldBar(together, SCREENS.hold);

  // The 3D stage describes what the mouse points at. In the banner, that text never hides what there is to click.
  const caption = document.querySelector('#stage #caption');
  if (caption) objective.append(caption);

  const paragraphs = (texts: readonly string[], className = '') => texts.map((text) => {
    const paragraph = document.createElement('p');
    paragraph.textContent = text;
    paragraph.className = className;
    return paragraph;
  });
  const fill = (section: HTMLElement, { title, texts }: Card, extra: readonly HTMLElement[] = []) => {
    section.querySelector('h1')?.replaceChildren(title);
    section.querySelector('.texts')?.replaceChildren(...paragraphs(texts), ...extra);
  };

  function toggleHints(open: boolean) {
    if (hints.hidden !== open) return;
    hints.hidden = !open;
    actions.onHintsToggled();
    if (open) (nextHint.hidden ? find('#close-hints') : nextHint).focus();
  }

  /** Erasing a game takes two clicks: the first one only changes the button. */
  let mustAsk = false;
  /** The demonstration is played without notebooks. */
  let needsNotebooks = false;
  /** What closing the notebooks does: start a new game, or go back to the welcome. */
  let isStarting = false;

  /** The notebooks have their own screen. It comes after the introduction, and can be opened again when resuming. */
  function showNotebooks(beforeStart: boolean) {
    isStarting = beforeStart;
    find('#close-notebooks').textContent = beforeStart ? SCREENS.notebooks.ready : SCREENS.notebooks.close;
    welcome.hidden = true;
    notebooks.hidden = false;
    find('#close-notebooks').focus();
  }
  function closeNotebooks() {
    notebooks.hidden = true;
    welcome.hidden = false;
    (resume.hidden ? start : resume).focus();
  }
  function startGame() {
    notebooks.hidden = true;
    welcome.hidden = true;
    actions.onStart();
  }
  find('#open-notebooks').addEventListener('click', () => showNotebooks(false));
  find('#close-notebooks').addEventListener('click', () => (isStarting ? startGame() : closeNotebooks()));

  start.addEventListener('click', () => {
    if (mustAsk) {
      mustAsk = false;
      start.textContent = SCREENS.eraseGame;
      return;
    }
    if (needsNotebooks) showNotebooks(true);
    else startGame();
  });
  resume.addEventListener('click', () => {
    welcome.hidden = true;
    actions.onResume();
  });
  const showCredits = (open: boolean) => {
    find('#credits').hidden = !open;
    find(open ? '#close-credits' : '#open-credits').focus();
  };
  find('#open-credits').addEventListener('click', () => showCredits(true));
  find('#close-credits').addEventListener('click', () => showCredits(false));
  let onCard = () => {};
  cardButton.addEventListener('click', () => {
    card.hidden = true;
    onCard();
  });
  find('#confirm').addEventListener('click', actions.onConfirm);
  find('#open-hints').addEventListener('click', () => toggleHints(true));
  find('#close-hints').addEventListener('click', () => toggleHints(false));
  nextHint.addEventListener('click', actions.onHint);
  find('#sound').addEventListener('click', actions.onSound);
  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    toggleHints(false);
    if (!find('#credits').hidden) showCredits(false);
    if (!notebooks.hidden) closeNotebooks();
  });

  return {
    /** True while a panel covers the game. */
    isCovered: () => [hints, welcome, notebooks, card].some((panel) => !panel.hidden),

    /** True while the players read the welcome, the notebooks' screen or a card: the puzzle must not show behind it. */
    isReading: () => [welcome, notebooks, card].some((panel) => !panel.hidden),

    showWelcome(text: Card, canResume: boolean, hasNotebooks: boolean) {
      fill(welcome, text);
      mustAsk = canResume;
      start.textContent = canResume ? SCREENS.newGame : SCREENS.start;
      resume.hidden = !canResume;
      needsNotebooks = hasNotebooks;
      // A new game shows them anyway.
      find('#open-notebooks').hidden = !hasNotebooks || !canResume;
      welcome.hidden = false;
      (canResume ? resume : start).focus();
    },

    /** A text with one button. "mouse": the player who must now take it. */
    showCard(text: Card, { label, mouse, note, onClose }: {
      readonly label: string; readonly mouse?: Player; readonly note?: string; readonly onClose: () => void;
    }) {
      fill(card, text, [
        ...(mouse ? paragraphs([SCREENS.takeMouse(mouse)], 'handover') : []),
        ...(note ? paragraphs([note], 'credit') : []),
      ]);
      cardButton.textContent = label;
      onCard = onClose;
      card.hidden = false;
      cardButton.focus();
    },

    /** Everything around the current puzzle. Without a goal, only the panels remain. */
    showPuzzle(goal: string | undefined, mouse: Player, isTogether: boolean) {
      const isPlaying = goal !== undefined;
      objective.hidden = !isPlaying;
      tools.hidden = !isPlaying;
      answer.hidden = !isPlaying || isTogether;
      together.hidden = !isPlaying || !isTogether;
      find('#goal').textContent = goal ?? '';
      find('#mouse').textContent = SCREENS.mouse(mouse);
    },

    showAnswer(hold: Hold, status: AnswerStatus) {
      updateHold(hold, SCREENS.answer[status] || undefined);
      find('#answer p').textContent = SCREENS.answer[status];
    },

    showHints(shown: readonly string[]) {
      find('#hints ol').replaceChildren(...shown.map((text, i) => {
        const item = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = SCREENS.hints.names[i] ?? '';
        item.append(name, ' ', text);
        return item;
      }));
      const ask = SCREENS.hints.ask[shown.length];
      nextHint.hidden = ask === undefined;
      nextHint.textContent = ask ?? '';
    },

    showSound(isOn: boolean) {
      find('#sound').textContent = isOn ? SCREENS.soundOn : SCREENS.soundOff;
    },
  };
}

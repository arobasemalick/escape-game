// The whole game. It links the rules, the saves, the common screens and the stage of each place.
import { createSound } from './audio/sound.ts';
import {
  changesHands, hintsShown, mouseHolder, restore, save, startCampaign, stepCampaign, type CampaignAction, type CampaignState,
} from './game/campaign.ts';
import { SCREENS } from './text/screens.ts';
import { createHoldKeys } from './ui/hold-keys.ts';
import { createScreens, type AnswerStatus } from './ui/screens.ts';

/**
 * "?story=secret" plays the real game. Until it is finished, the page shows the demonstration,
 * so that nobody sees the secret content by accident. Only the chosen one is loaded.
 */
const { story, createStage } = new URLSearchParams(location.search).get('story') === 'secret'
  ? await import('virtual:secret-game')
  : await import('./game-demo.ts');
const { campaign } = story;
const SAVE_KEY = `escape-game:${story.id}`;

function find(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing page element: ${selector}`);
  return element;
}

const saved = restore(campaign, localStorage.getItem(SAVE_KEY));
// A finished game has nothing left to resume.
const canResume = saved !== undefined && saved.phase !== 'finished';
let state: CampaignState = canResume ? saved : startCampaign(campaign);
/** What the last attempt gave, until the players change something. */
let status: AnswerStatus = 'ready';

const sound = createSound();
const stage = await createStage(find('#stage'), dispatch);
const screens = createScreens(find('#hud'), {
  onStart() {
    state = startCampaign(campaign);
    localStorage.removeItem(SAVE_KEY);
    enterPlace();
  },
  onResume() {
    playPlace();
    showPhase();
  },
  onConfirm: () => dispatch({ type: 'confirm' }),
  onHint: () => dispatch({ type: 'hint' }),
  onHintsToggled() {
    sound.play('page');
    refresh();
  },
  onSound: () => screens.showSound(!sound.toggle()),
});
const keys = createHoldKeys({
  isActive: () => state.phase === 'playing' && !screens.isCovered(),
  onPress: (player) => dispatch({ type: 'press', player }),
  onRelease: (player) => dispatch({ type: 'release', player }),
});

/** The only way to change the game: the rules decide, the page displays the result. */
function dispatch(action: CampaignAction) {
  const previous = state;
  state = stepCampaign(campaign, state, action);
  if (state.failedAttempts > previous.failedAttempts) {
    status = 'refused';
    sound.play('refuse');
  } else if (state.phase === 'playing' && (action.type === 'confirm' || (state.mustRelease && !previous.mustRelease))) {
    status = 'incomplete';
  } else if (state.values !== previous.values) {
    status = 'ready';
    // A slot that starts empty is typed in; the others are turned.
    const isTyped = action.type !== 'set' || campaign[state.puzzle]?.slots[action.slot]?.initial === undefined;
    if (action.type === 'set' || action.type === 'clear') sound.play(isTyped ? 'press' : 'turn');
  } else if (hintsShown(campaign, state).length > hintsShown(campaign, previous).length) sound.play('hint');
  else if (action.type === 'press' && state.holding[action.player] && !previous.holding[action.player]) sound.play('press');
  // While keys are held, this runs at every frame: only the gauge changes, and nothing is worth saving.
  const isHolding = action.type === 'press' || action.type === 'release' || action.type === 'wait';
  if (isHolding && state.phase === previous.phase && state.failedAttempts === previous.failedAttempts) {
    screens.showAnswer(state, status);
    return;
  }
  localStorage.setItem(SAVE_KEY, save(state));
  if (state.phase !== previous.phase || state.puzzle !== previous.puzzle) {
    if (state.phase === 'solved') {
      sound.play('open');
      if (state.puzzle === campaign.length - 1) sound.setAmbiences(story.ambiences.ending);
      refresh();
      document.body.dataset.celebrating = 'true';
      void stage.celebrate(state).then(() => {
        document.body.dataset.celebrating = 'false';
        showPhase();
      });
      return;
    }
    if (state.phase === 'playing' && changesHands(campaign, state)) enterPlace();
    else showPhase();
  } else refresh();
}

/** Music and background noises of the current place. */
function playPlace() {
  const place = campaign[state.puzzle]?.place ?? 1;
  sound.enter(place, story.ambiences[place]);
}

/** Announces the place, and who takes the mouse. */
function enterPlace() {
  const place = campaign[state.puzzle]?.place ?? 1;
  playPlace();
  sound.play('page');
  screens.showCard(story.places[place], { label: SCREENS.enter, mouse: mouseHolder(campaign, state), onClose: showPhase });
  refresh();
}

/** Shows what fits the state: the puzzle, what solving it gave, or the ending. */
function showPhase() {
  const success = story.puzzles[state.puzzle]?.success;
  if (state.phase === 'solved' && success) {
    sound.play('page');
    screens.showCard(success, { label: SCREENS.goOn, onClose: () => dispatch({ type: 'continue' }) });
  }
  if (state.phase === 'finished') {
    sound.play('finish');
    // Starting from a fresh page is the surest way to reset everything.
    screens.showCard(story.ending, { label: SCREENS.replay, note: SCREENS.credit, onClose: () => location.reload() });
  }
  refresh();
}

function refresh() {
  const isPlaying = state.phase === 'playing';
  const isCovered = screens.isCovered();
  if (isCovered) keys.releaseAll();
  stage.show(state);
  stage.setActive(isPlaying && !isCovered);
  const isTogether = campaign[state.puzzle]?.together ?? false;
  screens.showPuzzle(isPlaying && !screens.isReading() ? story.puzzles[state.puzzle]?.objective : undefined, mouseHolder(campaign, state), isTogether);
  screens.showAnswer(state, status);
  screens.showHints(hintsShown(campaign, state));
  // For the tests and the blind testers' referee, who know nothing about the puzzles.
  document.body.dataset.puzzle = String(state.puzzle + 1);
  document.body.dataset.phase = state.phase;
  document.body.dataset.won = String(state.phase === 'finished');
  document.body.dataset.failedAttempts = String(state.failedAttempts);
}

let previous = performance.now();
requestAnimationFrame(function animate(now) {
  // After a pause (hidden tab), time resumes where it was.
  const elapsed = Math.min(now - previous, 100);
  previous = now;
  if (state.holding[1] && state.holding[2]) dispatch({ type: 'wait', ms: elapsed });
  requestAnimationFrame(animate);
});

screens.showWelcome(story.welcome, canResume);
refresh();

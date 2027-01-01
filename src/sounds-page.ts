// Listening page: the user picks the sounds of the game by ear, without seeing the game.
import '@fontsource/limelight/latin-400.css';
import '@fontsource/josefin-sans/latin-400.css';
import { PIECES } from './audio/music.ts';
import { AMBIENCES, LEVELS, createEffects, type Effect } from './audio/sound.ts';
import type { Ambience } from './game/story.ts';

const BACKGROUNDS: readonly { name: string; note: string; ambience: Ambience }[] = [
  { name: 'Pluie derrière une vitre', note: 'Celle du prototype', ambience: 'rain' },
  { name: 'Vent autour de la maison', note: 'Un souffle grave, qui monte et descend', ambience: 'wind' },
  { name: 'Feu de cheminée', note: 'Des crépitements au hasard', ambience: 'fire' },
];

const EFFECTS: readonly { name: string; note: string; effect: Effect }[] = [
  { name: 'Cran', note: 'Une molette tourne', effect: 'turn' },
  { name: 'Touche', note: 'Un appui léger', effect: 'press' },
  { name: 'Papier', note: 'Un texte s’ouvre', effect: 'page' },
  { name: 'Indice', note: 'Les joueurs demandent un indice', effect: 'hint' },
  { name: 'Refus', note: 'La réponse est fausse', effect: 'refuse' },
  { name: 'Réussite', note: 'Une énigme est résolue', effect: 'open' },
  { name: 'Fin', note: 'La partie est gagnée', effect: 'finish' },
];

const main = document.querySelector('main');
if (!main) throw new Error('Missing page element: main');

const context = new AudioContext();
const master = new GainNode(context, { gain: 1 });
master.connect(context.destination);
const effectsGain = new GainNode(context, { gain: LEVELS.effects });
effectsGain.connect(master);
const effects = createEffects(context, effectsGain);
const answer = document.createElement('textarea');
const kept = new Map<string, HTMLInputElement>();

function add(parent: HTMLElement, tag: string, text: string) {
  const element = parent.appendChild(document.createElement(tag));
  element.textContent = text;
  return element;
}

function writeAnswer() {
  const refused = [...kept].filter(([, box]) => !box.checked).map(([name]) => name);
  answer.value = `Je garde tout${refused.length ? `, sauf : ${refused.join(' ; ')}` : ''}.\nÀ refaire : `;
}

/** A line with a name, a button and a box to tick. Returns the button. */
function addLine(list: HTMLElement, name: string, note: string, label: string) {
  const line = add(list, 'li', '');
  add(add(line, 'div', name), 'small', note);
  const button = add(line, 'button', label);
  button.setAttribute('aria-label', `${label} : ${name}`);
  const choice = add(line, 'label', '');
  const box = choice.appendChild(document.createElement('input'));
  box.type = 'checkbox';
  box.checked = true;
  box.addEventListener('change', writeAnswer);
  choice.append('Garder');
  kept.set(name, box);
  return button;
}

function showPlaying(button: HTMLElement, name: string, isPlaying: boolean) {
  button.textContent = isPlaying ? 'Arrêter' : 'Écouter';
  button.setAttribute('aria-label', `${button.textContent} : ${name}`);
  button.setAttribute('aria-pressed', String(isPlaying));
}

add(main, 'h1', 'Choix des sons');
add(main, 'p', 'Écoutez, puis décochez ce qui ne vous plaît pas. Une ambiance et une musique peuvent jouer ensemble, comme dans le jeu. Rien ici ne parle des énigmes.');

add(main, 'h2', 'Musiques');
add(main, 'p', 'Une seule à la fois. Le jeu enchaînera celles que vous gardez.');
const musics = add(main, 'ul', '');
const player = new Audio();
const musicGain = new GainNode(context);
context.createMediaElementSource(player).connect(musicGain).connect(master);
let stopMusic: () => void = () => undefined;
for (const piece of PIECES) {
  const button = addLine(musics, piece.title, `${piece.performer}, ${piece.licence}`, 'Écouter');
  button.addEventListener('click', () => {
    const wasPlaying = button.getAttribute('aria-pressed') === 'true';
    stopMusic();
    if (wasPlaying) return;
    void context.resume();
    musicGain.gain.value = piece.gain;
    player.src = `${import.meta.env.BASE_URL}audio/${piece.file}`;
    void player.play();
    showPlaying(button, piece.title, true);
    stopMusic = () => {
      player.pause();
      showPlaying(button, piece.title, false);
      stopMusic = () => undefined;
    };
  });
}
player.addEventListener('ended', () => stopMusic());

add(main, 'h2', 'Ambiances');
add(main, 'p', 'Elles jouent en fond, très bas. Toutes ne serviront pas forcément.');
const ambiences = add(main, 'ul', '');
for (const { name, note, ambience } of BACKGROUNDS) {
  const button = addLine(ambiences, name, note, 'Écouter');
  let gain: GainNode | undefined;
  button.addEventListener('click', () => {
    void context.resume();
    if (!gain) {
      gain = new GainNode(context, { gain: 0 });
      gain.connect(master);
      AMBIENCES[ambience](context, gain);
    }
    const isPlaying = button.getAttribute('aria-pressed') !== 'true';
    gain.gain.setTargetAtTime(isPlaying ? LEVELS[ambience] : 0, context.currentTime, 0.3);
    showPlaying(button, name, isPlaying);
  });
}

add(main, 'h2', 'Bruitages');
const sounds = add(main, 'ul', '');
for (const { name, note, effect } of EFFECTS) {
  addLine(sounds, name, note, 'Écouter').addEventListener('click', () => {
    void context.resume();
    effects[effect]();
  });
}

add(main, 'h2', 'Votre réponse');
add(main, 'p', 'Copiez ce texte dans la conversation, et complétez-le si vous voulez.');
answer.setAttribute('aria-label', 'Votre réponse');
main.append(answer);
writeAnswer();

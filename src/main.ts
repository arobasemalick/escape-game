import * as THREE from 'three';
import { EXAMPLE_GAME } from './game/example.ts';
import { createSound } from './audio/sound.ts';
import { GAME } from './game/selected.ts';
import { createGame, step, type GameAction } from './game/rules.ts';
import { createSmokingRoom } from './scene/smoking-room.ts';
import { createCameraRig, isViewName, type ViewName } from './scene/views.ts';
import { MESSAGES } from './text/messages.ts';
import { createHoldKeys } from './ui/hold-keys.ts';
import { createHud } from './ui/hud.ts';
import { createHotspotLayer, type Hotspot } from './ui/hotspots.ts';

const options = new URLSearchParams(location.search);
function find<T extends HTMLElement>(selector: string): T {
  const element = document.querySelector<T>(selector);
  if (!element) throw new Error(`Missing page element: ${selector}`);
  return element;
}
const canvas = find<HTMLCanvasElement>('#scene');

const content = GAME;
let state = createGame(content);
/** True from a refusal until the players change something. */
let justFailed = false;

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; // fits bright lights into what a screen can show
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const { scene, decanters, cabinet, animate } = createSmokingRoom(content, state.dials);

// Light panels that exist only while the reflections are captured, as in a photo studio:
// they draw the highlights on the brass and the lacquer.
const studioPanels = new THREE.Group();
for (const [x, width] of [[-2.4, 0.5], [0.4, 0.5], [2.9, 0.4]] as const) {
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(width, 2.2),
    new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd3a0').multiplyScalar(2.2), side: THREE.DoubleSide }),
  );
  panel.position.set(x, 1.8, 7.6);
  studioPanels.add(panel);
}
scene.add(studioPanels);

// Reflections: the room is captured from its center, and every object mirrors that image.
const reflectionCapture = new THREE.PMREMGenerator(renderer);
const reflections = reflectionCapture.fromScene(scene, 0.02, 0.05, 20, {
  size: 256,
  position: new THREE.Vector3(0, 1.4, 2.4),
});
scene.environment = reflections.texture;
scene.environmentIntensity = 0.55;
reflectionCapture.dispose();
scene.remove(studioPanels);
// Shadows are computed once, then again only while something that casts one is moving.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const requestedView = options.get('view');
const rig = createCameraRig(isViewName(requestedView) ? requestedView : 'room');
const { camera } = rig;

/** The only way to change the game: the rules decide, the scene displays the result. */
function dispatch(action: GameAction) {
  const previous = state;
  state = step(content, state, action);
  if (action.type === 'turn') {
    justFailed = false;
    cabinet.showDials(state.dials);
    sound.play('turn');
  }
  if (state.failedAttempts > previous.failedAttempts) {
    justFailed = true;
    sound.play('refuse');
  }
  reportProgress();
  hud.update(state, justFailed);
  // A win opens the cabinet whatever the content is.
  if (state.phase === 'open' && previous.phase !== 'open') win();
}

function win() {
  hideControls();
  hud.showObjective(false);
  cabinet.open();
  sound.play('open');
}

const boxOf = (...objects: THREE.Object3D[]) => {
  const box = new THREE.Box3();
  // "true" measures every point: otherwise the box of a rotated object is too large.
  for (const object of objects) box.expandByObject(object, true);
  return box;
};

/** A dial is two zones: its left half goes back one symbol, its right half goes forward. */
function dialHotspots(object: THREE.Object3D, dial: number): Hotspot[] {
  const whole = boxOf(object).expandByVector(new THREE.Vector3(0.012, 0.012, 0));
  const middle = (whole.min.x + whole.max.x) / 2;
  const [left, right] = [whole.clone(), whole.clone()];
  left.max.x = middle;
  right.min.x = middle;
  return [
    {
      box: left, arrow: 'left', label: MESSAGES.previousSymbol(dial + 1),
      onClick: () => dispatch({ type: 'turn', dial, direction: -1 }),
    },
    {
      box: right, arrow: 'right', label: MESSAGES.nextSymbol(dial + 1),
      onClick: () => dispatch({ type: 'turn', dial, direction: 1 }),
    },
  ];
}

const HOTSPOTS: Record<ViewName, readonly Hotspot[]> = {
  room: [
    {
      box: boxOf(...decanters.map(({ object }) => object)).expandByScalar(0.06),
      label: MESSAGES.decanters, caption: MESSAGES.decanters, onClick: () => goTo('decanters'),
    },
    {
      box: boxOf(cabinet.group),
      label: MESSAGES.cabinet, caption: MESSAGES.cabinet, onClick: () => goTo('cabinet'),
    },
  ],
  decanters: decanters.map(({ liqueur, object }) => ({
    box: boxOf(object).expandByScalar(0.03), label: MESSAGES.liqueur(liqueur), caption: MESSAGES.liqueur(liqueur),
  })),
  cabinet: cabinet.dials.flatMap(dialHotspots),
};

const hotspots = createHotspotLayer(find('#hotspots'), find('#caption'));
const backButton = find<HTMLButtonElement>('#back');
backButton.textContent = MESSAGES.back;

const sound = createSound();
const soundButton = find<HTMLButtonElement>('#sound');
soundButton.textContent = MESSAGES.soundOn;
soundButton.addEventListener('click', () => {
  soundButton.textContent = sound.toggle() ? MESSAGES.soundOff : MESSAGES.soundOn;
});

const hud = createHud(find('#hud'), {
  onStart: () => {
    sound.start();
    soundButton.hidden = false;
    hud.showObjective(true);
    showControls();
  },
  // Starting from a fresh page is the surest way to reset everything.
  onReplay: () => location.reload(),
});

/** True when the players can act: not during the welcome, a camera move or the ending. */
let canPlay = false;
const keys = createHoldKeys({
  isActive: () => canPlay && rig.view === 'cabinet',
  onPress: (player) => dispatch({ type: 'press', player }),
  onRelease: (player) => dispatch({ type: 'release', player }),
});

/** Zones, buttons and keys stop while the camera moves, and come back when it arrives. */
function goTo(view: ViewName) {
  if (!canPlay || view === rig.view) return;
  hideControls();
  keys.releaseAll();
  rig.go(view);
}
function hideControls() {
  canPlay = false;
  hotspots.clear();
  backButton.hidden = true;
  hud.showHold(false);
}
function showControls() {
  canPlay = true;
  hotspots.show(HOTSPOTS[rig.view], camera);
  backButton.hidden = rig.view === 'room';
  hud.update(state, justFailed);
  hud.showHold(rig.view === 'cabinet');
}

/** Lets the blind testers' referee follow the game without knowing the puzzle. */
function reportProgress() {
  document.body.dataset.won = String(state.phase === 'open');
  document.body.dataset.failedAttempts = String(state.failedAttempts);
}

/** Lets tests check the doors without taking a picture. */
function reportDoors() {
  document.body.dataset.cabinet = cabinet.isOpen ? 'open' : 'closed';
}

/** Above roughly 2560 × 1440, fewer pixels are computed and the browser scales the image up. */
const MAX_PIXELS = 2560 * 1440;
function resize() {
  const { innerWidth: width, innerHeight: height } = window;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, Math.sqrt(MAX_PIXELS / (width * height))));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  hotspots.position(camera);
}
window.addEventListener('resize', resize);
resize();

if (options.has('still')) {
  // A single frame without controls, for automated screenshots.
  // This shortcut skips the puzzle and shows its solution: it is refused with any other content.
  if (options.has('open') && content === EXAMPLE_GAME) cabinet.open();
  animate(12, 12);
  reportDoors();
  renderer.render(scene, camera);
  document.body.dataset.ready = 'true';
} else {
  reportDoors();
  reportProgress();
  hud.showWelcome();
  backButton.addEventListener('click', () => goTo('room'));
  window.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') goTo('room');
  });
  const stats = options.has('perf') ? document.body.appendChild(document.createElement('div')) : null;
  if (stats) stats.id = 'perf';
  let frames = 0;
  let since = performance.now();
  let previous = since;
  renderer.setAnimationLoop((ms: number) => {
    // After a pause (hidden tab), animations resume where they were instead of jumping to their end.
    const elapsed = Math.min(Math.max(ms - previous, 0), 100) / 1000;
    previous = ms;
    if (rig.animate(elapsed)) showControls();
    if (state.holding[1] && state.holding[2]) dispatch({ type: 'wait', ms: elapsed * 1000 });
    if (animate(ms / 1000, elapsed)) {
      renderer.shadowMap.needsUpdate = true;
      if (cabinet.isOpen) {
        reportDoors();
        hud.showEnding();
      }
    }
    renderer.render(scene, camera);
    frames++;
    if (stats && ms - since > 1000) {
      const size = renderer.getDrawingBufferSize(new THREE.Vector2());
      stats.textContent = `${Math.round((frames * 1000) / (ms - since))} fps · ${size.x} × ${size.y}`;
      frames = 0;
      since = ms;
    }
  });
}

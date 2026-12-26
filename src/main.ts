import * as THREE from 'three';
import { createSmokingRoom } from './scene/smoking-room.ts';

type Point = [x: number, y: number, z: number];
type View = { position: Point; target: Point; fov: number };

const VIEWS: Record<'room' | 'decanters', View> = {
  room: { position: [0.3, 1.5, 7.5], target: [0, 1.4, 0], fov: 30 },
  decanters: { position: [0.55, 1.42, 2.5], target: [0.12, 1.2, 0.2], fov: 38 },
};

const options = new URLSearchParams(location.search);
const canvas = document.querySelector<HTMLCanvasElement>('#scene');
if (!canvas) throw new Error('Scene canvas not found');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.toneMapping = THREE.ACESFilmicToneMapping; // fits bright lights into what a screen can show
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;

const { scene, animate } = createSmokingRoom();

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
// Nothing moves in the room, so shadows computed once stay valid.
renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.needsUpdate = true;

const view = options.get('view') === 'decanters' ? VIEWS.decanters : VIEWS.room;
const camera = new THREE.PerspectiveCamera(view.fov, 1, 0.05, 30);
camera.position.set(...view.position);
camera.lookAt(...view.target);

/** Above roughly 2560 × 1440, fewer pixels are computed and the browser scales the image up. */
const MAX_PIXELS = 2560 * 1440;
function resize() {
  const { innerWidth: width, innerHeight: height } = window;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, Math.sqrt(MAX_PIXELS / (width * height))));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
window.addEventListener('resize', resize);
resize();

if (options.has('still')) {
  // A single frame, for automated screenshots.
  animate(12);
  renderer.render(scene, camera);
  document.body.dataset.ready = 'true';
} else {
  const stats = options.has('perf') ? document.body.appendChild(document.createElement('div')) : null;
  if (stats) stats.id = 'perf';
  let frames = 0;
  let since = performance.now();
  renderer.setAnimationLoop((ms: number) => {
    animate(ms / 1000);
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

// What every page needs to draw a scene: the renderer, its size, and the reflections on brass and lacquer.
import * as THREE from 'three';

export function createRenderer(canvas: HTMLCanvasElement): THREE.WebGLRenderer {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; // fits bright lights into what a screen can show
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Shadows are computed once, then again only while something that casts one is moving.
  renderer.shadowMap.autoUpdate = false;
  return renderer;
}

/** The scene is captured from its center, and every object mirrors that image. */
export function captureReflections(renderer: THREE.WebGLRenderer, scene: THREE.Scene) {
  // Light panels that exist only during the capture, as in a photo studio:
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
  renderer.shadowMap.needsUpdate = true;
  const capture = new THREE.PMREMGenerator(renderer);
  const reflections = capture.fromScene(scene, 0.02, 0.05, 20, { size: 256, position: new THREE.Vector3(0, 1.4, 2.4) });
  scene.environment = reflections.texture;
  scene.environmentIntensity = 0.55;
  capture.dispose();
  scene.remove(studioPanels);
  renderer.shadowMap.needsUpdate = true;
}

/** Above roughly 2560 × 1440, fewer pixels are computed and the browser scales the image up. */
const MAX_PIXELS = 2560 * 1440;

export function fitToWindow(renderer: THREE.WebGLRenderer, camera: THREE.PerspectiveCamera) {
  const { innerWidth: width, innerHeight: height } = window;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, Math.sqrt(MAX_PIXELS / (width * height))));
  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

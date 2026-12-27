// The fixed points of view, and the camera that glides from one to another.
import * as THREE from 'three';

type Point = readonly [x: number, y: number, z: number];
interface View {
  readonly position: Point;
  readonly target: Point;
  /** Vertical field of view, in degrees: the smaller it is, the closer things look. */
  readonly fov: number;
}

export type ViewName = 'room' | 'decanters' | 'cabinet';

const VIEWS: Record<ViewName, View> = {
  room: { position: [0.3, 1.5, 7.5], target: [0, 1.4, 0], fov: 30 },
  decanters: { position: [0.55, 1.42, 2.5], target: [0.12, 1.2, 0.2], fov: 38 },
  cabinet: { position: [2.3, 1.22, 2.55], target: [2.5, 0.83, 0.5], fov: 35 },
};

export const isViewName = (name: string | null): name is ViewName => name !== null && Object.hasOwn(VIEWS, name);

const GLIDE_SECONDS = 1.2;

/** Starts and stops gently: speed and acceleration are zero at both ends. */
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

export function createCameraRig(start: ViewName) {
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  const target = new THREE.Vector3();
  const from = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0 };
  const to = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  let view = start;
  let progress = 1;

  function place(t: number) {
    camera.position.lerpVectors(from.position, to.position, t);
    target.lerpVectors(from.target, to.target, t);
    camera.fov = THREE.MathUtils.lerp(from.fov, VIEWS[view].fov, t);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function go(name: ViewName) {
    from.position.copy(camera.position);
    from.target.copy(target);
    from.fov = camera.fov;
    view = name;
    to.position.set(...VIEWS[name].position);
    to.target.set(...VIEWS[name].target);
    progress = 0;
  }

  go(start);
  progress = 1;
  place(1);

  return {
    camera,
    go,
    get view() {
      return view;
    },
    /** Returns true at the moment the camera arrives. */
    animate(elapsed: number): boolean {
      if (progress === 1) return false;
      progress = Math.min(1, progress + elapsed / GLIDE_SECONDS);
      place(smooth(progress));
      return progress === 1;
    },
  };
}

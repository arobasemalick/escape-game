// Fixed points of view, and the camera that glides from one to another.
import * as THREE from 'three';

type Point = readonly [x: number, y: number, z: number];
export interface View {
  readonly position: Point;
  readonly target: Point;
  /** Vertical field of view, in degrees: the smaller it is, the closer things look. */
  readonly fov: number;
  /** Where "Back" leads. By default, to the view of the whole place. */
  readonly parent?: string;
}

const GLIDE_SECONDS = 1.2;

/** Starts and stops gently: speed and acceleration are zero at both ends. */
const smooth = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

export function createCameraRig<Name extends string>(views: Readonly<Record<Name, View>>, start: Name) {
  const camera = new THREE.PerspectiveCamera(30, 1, 0.05, 30);
  const target = new THREE.Vector3();
  const from = { position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0 };
  const to = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  let view = start;
  let progress = 1;

  function place(t: number) {
    camera.position.lerpVectors(from.position, to.position, t);
    target.lerpVectors(from.target, to.target, t);
    camera.fov = THREE.MathUtils.lerp(from.fov, views[view].fov, t);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  function go(name: Name) {
    from.position.copy(camera.position);
    from.target.copy(target);
    from.fov = camera.fov;
    view = name;
    to.position.set(...views[name].position);
    to.target.set(...views[name].target);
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

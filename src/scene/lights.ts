// Lights shared by every place.
import * as THREE from 'three';

export const WARM_LIGHT = '#ffc88f';

/** Light bulb: shines in every direction. The shade's shadow is what shapes the cones of light. */
export function createBulb(intensity: number, range: number, castShadow: boolean): THREE.PointLight {
  const light = new THREE.PointLight(WARM_LIGHT, intensity, range, 2);
  if (castShadow) {
    light.castShadow = true;
    light.shadow.mapSize.set(512, 512);
    light.shadow.camera.near = 0.03;
    light.shadow.camera.far = range;
    light.shadow.bias = -0.002;
    light.shadow.normalBias = 0.025;
    light.shadow.radius = 4;
  }
  return light;
}

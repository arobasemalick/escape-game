// Puts the scene together: room, furniture and lights.
import * as THREE from 'three';
import { RectAreaLightUniformsLib } from 'three/addons/lights/RectAreaLightUniformsLib.js';
import type { DialSymbol, GameContent } from '../game/content.ts';
import {
  createArmchair,
  createConsoleTable,
  createDecanter,
  createPlant,
  createSconce,
  createTableLamp,
} from './furniture.ts';
import { createCabinet } from './cabinet.ts';
import { createBulb } from './lights.ts';
import { createMaterials } from './materials.ts';
import { createRoom } from './room.ts';
import { placeAt } from './shapes.ts';
import type { View } from './views.ts';
import { createWindow } from './window.ts';

export type ViewName = 'room' | 'decanters' | 'cabinet';

export const VIEWS: Record<ViewName, View> = {
  room: { position: [0.3, 1.5, 7.5], target: [0, 1.4, 0], fov: 30 },
  decanters: { position: [0.55, 1.42, 2.5], target: [0.12, 1.2, 0.2], fov: 38 },
  cabinet: { position: [2.3, 1.22, 2.55], target: [2.5, 0.83, 0.5], fov: 35 },
};

export const isViewName = (name: string | null): name is ViewName => name !== null && Object.hasOwn(VIEWS, name);

export function createSmokingRoom(content: GameContent, dials: readonly DialSymbol[]) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#050706');
  const m = createMaterials();
  scene.add(createRoom(m));

  const window = createWindow(m, 1.15, 2.35);
  scene.add(placeAt(window.group, -2.58, 0.3, 0.05));

  const add = (object: THREE.Object3D, x: number, y: number, z: number, angle = 0) => {
    object.rotation.y = angle;
    scene.add(placeAt(object, x, y, z));
  };
  add(createConsoleTable(m), 0, 0, 0.34);
  const decanters = content.decanters.map(({ liqueur, stopper }, i) => {
    const object = createDecanter(liqueur, stopper, m);
    add(object, -0.7 + i * 0.28, 0.84, 0.36);
    return { liqueur, object };
  });
  const cabinet = createCabinet(content, dials, m);
  add(cabinet.group, 2.52, 0, 0.36);
  add(createTableLamp(m), 2.52, 1.36, 0.34);
  add(createArmchair(m), -1.75, 0.014, 1.7, 0.6);
  add(createPlant(m), -3.0, 0, 0.95, 0.4);

  // Sconces on both sides of the picture
  for (const x of [-1.13, 1.13]) {
    add(createSconce(m), x, 2.0, 0.02);
    scene.add(placeAt(createBulb(3.4, 7, true), x, 2.0, 0.15));
    // Part of the light passes through the fabric shade, without a sharp shadow.
    scene.add(placeAt(createBulb(1.1, 5, false), x, 2.0, 0.42));
  }
  scene.add(placeAt(createBulb(3.4, 7, true), 2.52, 1.76, 0.34));

  // Off-screen ceiling light: a single soft shadow that grounds the furniture.
  const ceilingLight = new THREE.SpotLight('#ffdcb4', 48, 10, 0.85, 1, 2);
  ceilingLight.position.set(0.9, 3.1, 3.6);
  ceilingLight.target.position.set(-0.4, 0, 1.3);
  ceilingLight.castShadow = true;
  ceilingLight.shadow.mapSize.set(2048, 2048);
  ceilingLight.shadow.bias = -0.0006;
  ceilingLight.shadow.radius = 6;
  scene.add(ceilingLight, ceilingLight.target);

  // Fill light from the players' side: it brings out the lacquer and the brass.
  const fillLight = new THREE.SpotLight('#ffd9ae', 24, 12, 0.6, 1, 2);
  fillLight.position.set(1.6, 2.6, 6.8);
  fillLight.target.position.set(1.2, 0.9, 0);
  scene.add(fillLight, fillLight.target);

  // Blue glow of the night coming in through the window
  RectAreaLightUniformsLib.init();
  const nightLight = new THREE.RectAreaLight('#5f8fb5', 1.4, 1.1, 2.2);
  nightLight.position.set(-2.58, 1.5, 0.12);
  nightLight.lookAt(-1.6, 0.6, 4);
  scene.add(nightLight);

  return {
    scene,
    decanters,
    cabinet,
    /** Takes the current time and the time since the last image, in seconds. Returns true when shadows must be computed again. */
    animate: (seconds: number, elapsed: number): boolean => {
      window.animate(seconds);
      return cabinet.animate(elapsed);
    },
  };
}

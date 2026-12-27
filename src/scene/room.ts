// The shell of the room: floor, walls, paneling and ceiling.
import * as THREE from 'three';
import type { Materials } from './materials.ts';
import { createBox, createMolding, placeAt, type Profile } from './shapes.ts';

export const ROOM = { width: 7, height: 3.2, depth: 8, wainscot: 0.95 } as const;

const SMALL_MOLDING: Profile = [[0, 0], [0, 0.014], [0.012, 0.022], [0.024, 0.014], [0.032, 0.004], [0.032, 0]];
const LARGE_MOLDING: Profile = [
  [0, 0], [0, 0.05], [0.018, 0.062], [0.045, 0.062], [0.052, 0.04], [0.075, 0.034], [0.09, 0.018], [0.09, 0],
];
const THIN_TRIM: Profile = [[0, 0], [0, 0.008], [0.008, 0.008], [0.008, 0]];
const PICTURE_FRAME: Profile = [[0, 0], [0, 0.055], [0.014, 0.06], [0.03, 0.05], [0.042, 0.032]];
const CORNICE: Profile = [
  [0, 0.2], [0.05, 0.19], [0.06, 0.13], [0.12, 0.09], [0.13, 0.05], [0.24, 0.035], [0.24, 0],
];
const COFFER: Profile = [[0, 0], [0, 0.05], [0.05, 0.08], [0.12, 0.08], [0.17, 0.04], [0.17, 0]];

/** Flat surface. With a tile size in meters, its texture repeats at that scale. */
export function createSurface(width: number, height: number, material: THREE.Material, tileSize?: number): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(width, height);
  if (tileSize) {
    const uvs = geometry.getAttribute('uv');
    for (let i = 0; i < uvs.count; i++) {
      uvs.setXY(i, (uvs.getX(i) * width) / tileSize, (uvs.getY(i) * height) / tileSize);
    }
  }
  const mesh = new THREE.Mesh(geometry, material);
  mesh.receiveShadow = true;
  return mesh;
}

type Bay = readonly [x: number, width: number];

/** A wall: paneled wainscot, chair rail, then green bays framed in mahogany. */
export function createWall(width: number, bays: readonly Bay[], m: Materials): THREE.Group {
  const group = new THREE.Group();
  const { height, wainscot } = ROOM;
  group.add(placeAt(createSurface(width, height, m.mahogany), 0, height / 2, 0));

  group.add(placeAt(createBox(width, wainscot, 0.03, m.paneling), 0, wainscot / 2, 0.015));
  group.add(placeAt(createBox(width, 0.15, 0.06, m.paneling), 0, 0.075, 0.03));
  group.add(placeAt(createBox(width, 0.045, 0.085, m.mahogany, 0.012), 0, wainscot, 0.042));
  group.add(placeAt(createBox(width, 0.012, 0.05, m.dullBrass), 0, wainscot - 0.045, 0.03));
  const panels = Math.round(width / 0.56);
  const step = width / panels;
  for (let i = 0; i < panels; i++) {
    const x = -width / 2 + (i + 0.5) * step;
    const panel = createMolding(step - 0.12, wainscot - 0.33, SMALL_MOLDING, m.paneling);
    group.add(placeAt(panel, x, 0.15 + (wainscot - 0.15) / 2, 0.03));
  }

  const bottom = wainscot + 0.1;
  const top = height - 0.32;
  const bayHeight = top - bottom;
  const y = (top + bottom) / 2;
  for (const [x, bayWidth] of bays) {
    group.add(placeAt(createSurface(bayWidth, bayHeight, m.wallpaper, 0.42), x, y, 0.006));
    group.add(placeAt(createMolding(bayWidth + 0.09, bayHeight + 0.09, LARGE_MOLDING, m.mahogany), x, y, 0));
    group.add(placeAt(createMolding(bayWidth - 0.12, bayHeight - 0.12, THIN_TRIM, m.brass), x, y, 0.006));
  }
  return group;
}

/** What every place has in common: two side walls, a coffered ceiling and its cornice. */
export function createSidesAndCeiling(m: Materials): THREE.Group {
  const group = new THREE.Group();
  const { width, height, depth } = ROOM;
  for (const side of [-1, 1]) {
    const sideWall = createWall(depth, [[-2.6, 2.1], [0, 2.5], [2.6, 2.1]], m);
    sideWall.rotation.y = (-side * Math.PI) / 2;
    group.add(placeAt(sideWall, (side * width) / 2, 0, depth / 2));
  }

  // Coffered ceiling and cornice
  for (const part of [
    createSurface(width, depth, m.ceiling),
    createMolding(width, depth, CORNICE, m.mahogany),
    createMolding(width - 1.5, depth - 1.5, COFFER, m.mahogany),
  ]) {
    part.rotation.x = Math.PI / 2;
    group.add(placeAt(part, 0, height, depth / 2));
  }
  return group;
}

export function createRoom(m: Materials): THREE.Group {
  const group = new THREE.Group();
  const { width, height, depth } = ROOM;

  const floor = createSurface(width, depth, m.parquet, 1.5);
  floor.rotation.x = -Math.PI / 2;
  group.add(placeAt(floor, 0, 0, depth / 2));

  const [rugWidth, rugDepth] = [3.9, 2.6];
  const rug = createBox(rugWidth, 0.014, rugDepth, m.rug);
  const rugUvs = rug.geometry.getAttribute('uv');
  const rugPositions = rug.geometry.getAttribute('position');
  for (let i = 0; i < rugUvs.count; i++) {
    rugUvs.setXY(i, rugPositions.getX(i) / rugWidth + 0.5, 0.5 - rugPositions.getZ(i) / rugDepth);
  }
  group.add(placeAt(rug, -0.1, 0.007, 2.15));

  // Back wall: window on the left, large picture in the center, cabinet on the right.
  group.add(createWall(width, [[0, 3.1], [2.52, 1.45]], m));
  group.add(createSidesAndCeiling(m));

  // Fluted pilasters between the bays
  for (const x of [-1.68, 1.68]) {
    group.add(placeAt(createBox(0.1, height, 0.09, m.mahogany, 0.012), x, height / 2, 0.045));
    for (const dx of [-0.022, 0.022]) {
      group.add(placeAt(createBox(0.008, height - 0.7, 0.008, m.brass), x + dx, height / 2, 0.092));
    }
  }

  // Picture: black and brass fans
  const picture = new THREE.Group();
  const canvas = createSurface(1.36, 1.36, m.fans);
  const canvasUvs = canvas.geometry.getAttribute('uv');
  for (let i = 0; i < canvasUvs.count; i++) {
    canvasUvs.setXY(i, canvasUvs.getX(i) * 1.36 * 3, canvasUvs.getY(i) * 1.36 * 5.12);
  }
  picture.add(placeAt(canvas, 0, 0, 0.03));
  picture.add(createMolding(1.44, 1.44, PICTURE_FRAME, m.brass));
  group.add(placeAt(picture, 0, 1.98, 0.01));
  return group;
}

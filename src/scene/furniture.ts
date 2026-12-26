import * as THREE from 'three';
import { createGlass, createLiqueur, type Materials } from './materials.ts';
import { seededRandom } from './patterns.ts';
import { createBox, createCushion, createMolding, createSolid, createTurned, placeAt } from './shapes.ts';

function createRing(radius: number, thickness: number, material: THREE.Material, segments = 64): THREE.Mesh {
  return createSolid(new THREE.TorusGeometry(radius, thickness, 8, segments), material);
}

/** Shell armchair: velvet rolls arranged in an arc. */
export function createArmchair(m: Materials): THREE.Group {
  const group = new THREE.Group();
  group.add(createTurned([[0, 0], [0.4, 0], [0.4, 0.07], [0, 0.07]], m.brass));
  group.add(placeAt(createCushion(0.94, 0.4, 0.9, 0.42, m.mustardVelvet), 0, 0.25, 0.02));
  group.add(placeAt(createCushion(0.74, 0.2, 0.78, 0.5, m.mustardVelvet), 0, 0.46, 0.1));
  const rolls = 9;
  for (let i = 0; i < rolls; i++) {
    const t = (i / (rolls - 1)) * 2 - 1;
    const angle = t * 1.95;
    // The back is tall in the middle and slopes down to the arms.
    const height = 0.42 + 0.34 * Math.cos(t * 1.5) ** 0.8;
    const roll = createCushion(0.25, height, 0.2, 0.62, m.mustardVelvet);
    roll.rotation.order = 'YXZ';
    roll.rotation.y = -angle;
    roll.rotation.x = -0.12;
    group.add(placeAt(roll, Math.sin(angle) * 0.44, 0.22 + height / 2, -Math.cos(angle) * 0.42 + 0.03));
  }
  return group;
}

/** Brass console table: interlocking circles and rectangles under a black marble top. */
export function createConsoleTable(m: Materials, width = 2.1, height = 0.84, depth = 0.42): THREE.Group {
  const group = new THREE.Group();
  const thickness = 0.018;
  group.add(placeAt(createBox(width, 0.035, depth, m.marble, 0.006), 0, height - 0.0175, 0));
  group.add(placeAt(createBox(width - 0.02, 0.018, depth - 0.02, m.brass), 0, height - 0.044, 0));
  const addBar = (x0: number, y0: number, x1: number, y1: number, z: number) => {
    const horizontal = y0 === y1;
    const bar = createBox(
      horizontal ? Math.abs(x1 - x0) + thickness : thickness,
      horizontal ? thickness : Math.abs(y1 - y0) + thickness,
      thickness,
      m.brass,
    );
    group.add(placeAt(bar, (x0 + x1) / 2, (y0 + y1) / 2, z));
  };
  const addRectangle = (x: number, y: number, w: number, h: number, z: number) => {
    addBar(x, y, x + w, y, z);
    addBar(x, y + h, x + w, y + h, z);
    addBar(x, y, x, y + h, z);
    addBar(x + w, y, x + w, y + h, z);
  };
  const frontZ = depth / 2 - 0.03;
  for (const z of [frontZ, -frontZ]) addRectangle(-width / 2 + 0.02, 0.01, width - 0.04, height - 0.06, z);
  for (const x of [-width / 2 + 0.02, width / 2 - 0.02]) {
    group.add(placeAt(createBox(thickness, thickness, depth - 0.06, m.brass), x, 0.01, 0));
  }
  for (const [x, y, w, h] of [
    [-0.72, 0.42, 0.86, 0.22], [-1.03, 0.12, 0.62, 0.2], [-0.28, 0.08, 0.6, 0.3],
    [0.44, 0.28, 0.59, 0.5], [0.12, 0.01, 0.72, 0.15], [-0.4, 0.64, 0.5, 0.14],
  ] as const) addRectangle(x, y, w, h, frontZ - thickness * 0.4);
  for (const [x, y, radius] of [[-0.68, 0.46, 0.28], [-0.1, 0.24, 0.215], [0.42, 0.42, 0.335]] as const) {
    const ring = createSolid(new THREE.TorusGeometry(radius, thickness * 0.62, 10, 72), m.brass);
    group.add(placeAt(ring, x, y, frontZ + thickness * 0.4));
  }
  return group;
}

export type StopperShape = 'ball' | 'cube' | 'pyramid' | 'ring' | 'needle' | 'clover' | 'crown' | 'hourglass';

/**
 * Stoppers are clues: each one must be recognizable from across the room by its
 * outline alone, without relying on color or small details. Their base is at y = 0.
 */
function createStopper(shape: StopperShape, material: THREE.Material): THREE.Object3D {
  switch (shape) {
    case 'ball':
      return placeAt(createSolid(new THREE.SphereGeometry(0.05, 32, 24), material), 0, 0.047, 0);
    case 'cube':
      return placeAt(createBox(0.088, 0.088, 0.088, material, 0.006), 0, 0.044, 0);
    case 'pyramid': {
      const pyramid = createSolid(new THREE.ConeGeometry(0.088, 0.1, 4), material);
      pyramid.rotation.y = Math.PI / 4;
      return placeAt(pyramid, 0, 0.05, 0);
    }
    case 'ring':
      return placeAt(createRing(0.05, 0.014, material), 0, 0.062, 0);
    case 'needle': {
      const needle = createTurned([[0, 0], [0.024, 0], [0.018, 0.15], [0, 0.19]], material, 4);
      needle.rotation.y = Math.PI / 4;
      return needle;
    }
    case 'clover': {
      const clover = new THREE.Group();
      for (const [x, y] of [[-0.034, 0.05], [0.034, 0.05], [0, 0.106]] as const) {
        const lobe = createSolid(new THREE.CylinderGeometry(0.031, 0.031, 0.03, 32), material);
        lobe.rotation.x = Math.PI / 2;
        clover.add(placeAt(lobe, x, y, 0));
      }
      clover.add(placeAt(createBox(0.014, 0.07, 0.02, material), 0, 0.035, 0));
      return clover;
    }
    case 'crown': {
      const outline = new THREE.Shape();
      outline.moveTo(-0.045, 0);
      for (const [x, y] of [[0.045, 0], [0.07, 0.1], [0.032, 0.05], [0, 0.115], [-0.032, 0.05], [-0.07, 0.1]] as const) {
        outline.lineTo(x, y);
      }
      const depth = 0.03;
      const crown = createSolid(new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: false }), material);
      return placeAt(crown, 0, 0, -depth / 2);
    }
    case 'hourglass':
      return createTurned([[0, 0], [0.05, 0], [0.05, 0.012], [0.008, 0.065], [0.05, 0.118], [0.05, 0.13], [0, 0.13]], material);
  }
}

export function createDecanter(color: string, shape: StopperShape, m: Materials, opacity = 0.92): THREE.Group {
  const group = new THREE.Group();
  const facets = 10;
  const glass = createTurned(
    [[0, 0], [0.066, 0], [0.074, 0.012], [0.074, 0.11], [0.06, 0.145], [0.024, 0.175], [0.02, 0.23], [0.032, 0.245]],
    createGlass(), facets,
  );
  glass.castShadow = false;
  glass.renderOrder = 1;
  const content = createTurned(
    [[0, 0.012], [0.066, 0.012], [0.066, 0.106], [0.055, 0.132], [0, 0.132]],
    createLiqueur(color, opacity), facets,
  );
  // The holder keeps the stopper's own offset, which places its base at y = 0.
  const stopperHolder = new THREE.Group().add(createStopper(shape, m.brass));
  group.add(content, glass, placeAt(stopperHolder, 0, 0.25, 0));
  group.add(placeAt(createSolid(new THREE.CylinderGeometry(0.034, 0.034, 0.008, 32), m.brass), 0, 0.246, 0));
  return group;
}

/** Liqueur cabinet: black lacquer, stepped top and brass rays. */
export function createCabinet(m: Materials): THREE.Group {
  const group = new THREE.Group();
  const [width, height, depth] = [1.2, 1.12, 0.46];
  const legHeight = 0.14;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const leg = createBox(0.055, legHeight, 0.055, m.brass);
    group.add(placeAt(leg, x * (width / 2 - 0.08), legHeight / 2, z * (depth / 2 - 0.07)));
  }
  group.add(placeAt(createBox(width, height, depth, m.lacquer, 0.02), 0, legHeight + height / 2, 0));
  group.add(placeAt(createBox(width + 0.012, 0.014, depth + 0.012, m.brass), 0, legHeight + 0.045, 0));
  // Stepped top
  const top = legHeight + height;
  group.add(placeAt(createBox(width - 0.12, 0.05, depth - 0.07, m.lacquer, 0.01), 0, top + 0.025, 0));
  group.add(placeAt(createBox(width - 0.24, 0.05, depth - 0.14, m.lacquer, 0.01), 0, top + 0.075, 0));
  group.add(placeAt(createBox(width - 0.115, 0.007, depth - 0.065, m.brass), 0, top + 0.05, 0));

  // Front: inlaid brass half sun shared by the two doors
  const frontZ = depth / 2 + 0.003;
  const [doorsWidth, doorsBottom, doorsHeight] = [width - 0.14, legHeight + 0.1, 0.62];
  const doorsCenter = doorsBottom + doorsHeight / 2;
  const doorsTrim = createMolding(doorsWidth, doorsHeight, [[0, 0], [0, 0.008], [0.012, 0.008], [0.012, 0]], m.brass);
  group.add(placeAt(doorsTrim, 0, doorsCenter, frontZ - 0.002));
  const rays = 14;
  const rayStart = 0.13;
  for (let i = 1; i < rays; i++) {
    const angle = -Math.PI / 2 + (i / rays) * Math.PI;
    const toTop = doorsHeight / Math.max(Math.cos(angle), 1e-3);
    const toSide = doorsWidth / 2 / Math.max(Math.abs(Math.sin(angle)), 1e-3);
    const rayEnd = Math.min(toTop, toSide) - 0.012;
    const ray = createBox(0.007, rayEnd - rayStart, 0.006, m.brass);
    ray.rotation.z = -angle;
    const middle = (rayEnd + rayStart) / 2;
    group.add(placeAt(ray, Math.sin(angle) * middle, doorsBottom + Math.cos(angle) * middle, frontZ));
  }
  for (const radius of [0.13, 0.1]) {
    const arc = createSolid(new THREE.TorusGeometry(radius, 0.005, 8, 48, Math.PI), m.brass);
    group.add(placeAt(arc, 0, doorsBottom + 0.004, frontZ));
  }
  group.add(placeAt(createBox(0.004, doorsHeight, 0.004, m.brass), 0, doorsCenter, frontZ));
  // Brass plate above the doors
  const plate = createBox(doorsWidth, 0.2, 0.012, m.dullBrass, 0.004);
  group.add(placeAt(plate, 0, doorsBottom + doorsHeight + 0.14, frontZ));
  return group;
}

/** Table lamp. Its shade is open at both ends, so the light leaves in two cones. */
export function createTableLamp(m: Materials): THREE.Group {
  const group = new THREE.Group();
  group.add(createTurned(
    [[0, 0], [0.085, 0], [0.085, 0.02], [0.065, 0.022], [0.065, 0.045], [0.045, 0.047], [0.045, 0.07], [0.012, 0.075], [0.012, 0.3], [0, 0.3]],
    m.brass,
  ));
  for (const y of [0.12, 0.17, 0.22]) {
    group.add(placeAt(createSolid(new THREE.SphereGeometry(0.034 - (y - 0.12) * 0.1, 32, 20), m.brass), 0, y, 0));
  }
  const [radius, height] = [0.17, 0.2];
  const outside = createSolid(new THREE.CylinderGeometry(radius, radius, height, 48, 1, true), m.shadeOutside);
  const insideRadius = radius * 0.985;
  const inside = new THREE.Mesh(new THREE.CylinderGeometry(insideRadius, insideRadius, height, 48, 1, true), m.shadeInside);
  group.add(placeAt(outside, 0, 0.4, 0), placeAt(inside, 0, 0.4, 0));
  for (const y of [0.3, 0.5]) {
    const trim = createRing(radius, 0.003, m.brass);
    trim.rotation.x = Math.PI / 2;
    group.add(placeAt(trim, 0, y, 0));
  }
  return group;
}

export function createSconce(m: Materials): THREE.Group {
  const group = new THREE.Group();
  group.add(placeAt(createBox(0.08, 0.26, 0.018, m.brass, 0.006), 0, -0.1, 0.012));
  group.add(placeAt(createBox(0.045, 0.33, 0.024, m.dullBrass, 0.006), 0, -0.1, 0.016));
  group.add(placeAt(createBox(0.018, 0.018, 0.11, m.brass), 0, -0.13, 0.07));
  const holder = createTurned([[0, -0.03], [0.012, -0.025], [0.02, 0], [0.036, 0.012], [0.036, 0.02], [0, 0.02]], m.brass);
  group.add(placeAt(holder, 0, -0.13, 0.13));
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.21, 40, 1, true), m.shadeFabric);
  group.add(placeAt(shade, 0, 0, 0.13));
  for (const y of [-0.105, 0.105]) {
    const trim = createRing(0.063, 0.004, m.brass, 48);
    trim.rotation.x = Math.PI / 2;
    group.add(placeAt(trim, 0, y, 0.13));
  }
  // Only the shade casts a shadow: the bracket would cut through the cone of light.
  group.traverse((object) => {
    object.castShadow = object === shade;
  });
  return group;
}

function createLeaf(length: number, width: number, droop: number, material: THREE.Material): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(1, 1, 8, 24);
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const u = positions.getX(i) * 2;
    const t = positions.getY(i) + 0.5;
    // Thin stem, then a wide blade that narrows to a point and droops.
    const blade = Math.max(0, (t - 0.3) / 0.7);
    const halfWidth = 0.008 + width * 0.5 * Math.sin(Math.PI * blade ** 0.7) ** 0.8;
    const fold = Math.abs(u) * halfWidth * 0.35;
    const y = length * (t - droop * 0.35 * t ** 3);
    const z = length * droop * t ** 2.2;
    positions.setXYZ(i, u * halfWidth, y + fold, z + Math.sin(t * 34) * 0.004 * Math.abs(u));
  }
  geometry.computeVertexNormals();
  return createSolid(geometry, material);
}

/** Banana plant in a faceted brass pot. */
export function createPlant(m: Materials): THREE.Group {
  const group = new THREE.Group();
  const random = seededRandom(42);
  const facetedBrass = m.brass.clone();
  facetedBrass.flatShading = true;
  group.add(createTurned(
    [[0, 0], [0.15, 0], [0.24, 0.19], [0.18, 0.38], [0.165, 0.38], [0.165, 0.34], [0, 0.34]],
    facetedBrass, 7,
  ));
  for (let i = 0; i < 11; i++) {
    const leaf = createLeaf(1.0 + random() * 0.75, 0.24 + random() * 0.1, 0.22 + random() * 0.42, m.leaf);
    leaf.rotation.y = i * 2.4 + random() * 0.5;
    group.add(placeAt(leaf, (random() - 0.5) * 0.1, 0.33, (random() - 0.5) * 0.1));
  }
  return group;
}

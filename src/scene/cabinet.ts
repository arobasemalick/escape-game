// The liqueur cabinet: a hollow lacquered case, two doors on hinges, and one dial per guest.
// It only displays what it is told: the rules live in game/rules.ts.
import * as THREE from 'three';
import { SYMBOLS, type DialSymbol, type GameContent, type Liqueur } from '../game/content.ts';
import { createDialFaces, createGlass, createLiqueur, type Materials } from './materials.ts';
import { createBox, createSolid, createTurned, placeAt } from './shapes.ts';

const CASE = { width: 1.2, height: 1.12, depth: 0.46, legHeight: 0.14 } as const;
/** Opening closed by the two doors, centered on the front. */
const DOORS = { width: CASE.width - 0.14, height: 0.62, bottom: CASE.legHeight + 0.1 } as const;
const FRONT_Z = CASE.depth / 2;
const PLATE_Y = DOORS.bottom + DOORS.height + 0.14;

const DIAL_SPACING = 0.2;
const DIAL_RADIUS = 0.08;
const FLIP_SECONDS = 0.28;
const OPENING_SECONDS = 1.8;
const OPEN_ANGLE = 1.85;
const INSIDE_LIGHT = 1.1;

const easeInOut = (t: number) => t * t * (3 - 2 * t);

/** A single block with a rectangular hole behind the doors, closed by a back panel. */
function createCase(m: Materials): THREE.Group {
  const group = new THREE.Group();
  const [halfWidth, halfHeight, bevel] = [CASE.width / 2, CASE.height / 2, 0.012];
  const outline = new THREE.Shape([
    new THREE.Vector2(-halfWidth, -halfHeight), new THREE.Vector2(halfWidth, -halfHeight),
    new THREE.Vector2(halfWidth, halfHeight), new THREE.Vector2(-halfWidth, halfHeight),
  ]);
  const centerY = CASE.legHeight + halfHeight;
  const [holeX, holeBottom] = [DOORS.width / 2, DOORS.bottom - centerY];
  const holeTop = holeBottom + DOORS.height;
  outline.holes.push(new THREE.Path([
    new THREE.Vector2(-holeX, holeBottom), new THREE.Vector2(-holeX, holeTop),
    new THREE.Vector2(holeX, holeTop), new THREE.Vector2(holeX, holeBottom),
  ]));
  const geometry = new THREE.ExtrudeGeometry(outline, {
    depth: CASE.depth - bevel * 2, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 3,
  });
  group.add(placeAt(createSolid(geometry, m.lacquer), 0, centerY, -FRONT_Z + bevel));

  // Back panel: the same brass fans as the picture. The texture repeats 3 × 5.12 times per meter.
  const back = new THREE.PlaneGeometry(DOORS.width, DOORS.height);
  const uvs = back.getAttribute('uv');
  for (let i = 0; i < uvs.count; i++) {
    uvs.setXY(i, uvs.getX(i) * DOORS.width * 3, uvs.getY(i) * DOORS.height * 5.12);
  }
  group.add(placeAt(createSolid(back, m.fans), 0, DOORS.bottom + DOORS.height / 2, -FRONT_Z + 0.02));
  return group;
}

/** Two doors sharing an inlaid half sun. Each one turns around its outer edge. */
function createDoors(m: Materials) {
  const hinges = {
    left: placeAt(new THREE.Group(), -DOORS.width / 2, 0, FRONT_Z),
    right: placeAt(new THREE.Group(), DOORS.width / 2, 0, FRONT_Z),
  };
  type Side = keyof typeof hinges;
  /** Places an object using the cabinet's coordinates, while attaching it to a door. */
  const attach = (side: Side, object: THREE.Object3D, x: number, y: number, z: number) => {
    const hinge = hinges[side];
    hinge.add(placeAt(object, x - hinge.position.x, y, z - hinge.position.z));
  };
  const centerY = DOORS.bottom + DOORS.height / 2;
  const top = DOORS.bottom + DOORS.height;
  const inlayZ = FRONT_Z + 0.003;
  const [trim, thickness, gap] = [0.012, 0.024, 0.001];

  for (const [side, sign] of [['left', -1], ['right', 1]] as const) {
    const width = DOORS.width / 2;
    const leaf = createBox(width - gap * 2, DOORS.height - gap * 2, thickness, m.lacquer);
    attach(side, leaf, (sign * width) / 2, centerY, FRONT_Z - thickness / 2);
    for (const y of [DOORS.bottom + trim / 2, top - trim / 2]) {
      attach(side, createBox(width - gap, trim, 0.008, m.brass), (sign * width) / 2, y, inlayZ);
    }
    attach(side, createBox(trim, DOORS.height, 0.008, m.brass), sign * (width - trim / 2), centerY, inlayZ);
    for (const radius of [0.13, 0.1]) {
      const arc = createSolid(new THREE.TorusGeometry(radius, 0.005, 8, 24, Math.PI / 2), m.brass);
      if (side === 'left') arc.rotation.z = Math.PI / 2;
      attach(side, arc, 0, DOORS.bottom + 0.004, inlayZ);
    }
  }

  const rays = 14;
  const rayStart = 0.13;
  for (let i = 1; i < rays; i++) {
    const angle = -Math.PI / 2 + (i / rays) * Math.PI;
    const toTop = DOORS.height / Math.max(Math.cos(angle), 1e-3);
    const toSide = DOORS.width / 2 / Math.max(Math.abs(Math.sin(angle)), 1e-3);
    const rayEnd = Math.min(toTop, toSide) - 0.012;
    const ray = createBox(0.007, rayEnd - rayStart, 0.006, m.brass);
    ray.rotation.z = -angle;
    const middle = (rayEnd + rayStart) / 2;
    // The central ray belongs to the right door and hides the gap between the two.
    const side: Side = i < rays / 2 ? 'left' : 'right';
    attach(side, ray, Math.sin(angle) * middle, DOORS.bottom + Math.cos(angle) * middle, inlayZ);
  }
  attach('right', createBox(0.004, DOORS.height, 0.004, m.brass), 0, centerY, inlayZ);
  return hinges;
}

function createLiqueurGlass(liqueur: Liqueur, m: Materials): THREE.Group {
  const group = new THREE.Group();
  const bowl = createTurned([[0.004, 0.085], [0.03, 0.105], [0.04, 0.14], [0.043, 0.2]], createGlass(), 24);
  bowl.castShadow = false;
  bowl.renderOrder = 1;
  const content = createTurned([[0, 0.092], [0.025, 0.105], [0.035, 0.14], [0.037, 0.172], [0, 0.172]], createLiqueur(liqueur), 24);
  const stem = createTurned([[0, 0], [0.034, 0], [0.034, 0.005], [0.005, 0.012], [0.005, 0.086], [0, 0.09]], m.brass, 24);
  group.add(stem, content, bowl);
  return group;
}

/** A dial works like a coin: it flips around its vertical axis, with the next symbol on its other side. */
function createDial(start: DialSymbol, faces: ReturnType<typeof createDialFaces>, m: Materials) {
  const group = new THREE.Group();
  const ring = createSolid(new THREE.TorusGeometry(DIAL_RADIUS, 0.007, 12, 64), m.brass);
  const recess = new THREE.Mesh(new THREE.CircleGeometry(DIAL_RADIUS, 48), new THREE.MeshBasicMaterial({ color: '#050504' }));
  group.add(recess, ring);

  const coin = placeAt(new THREE.Group(), 0, 0, 0.006);
  const thickness = 0.006;
  const edge = new THREE.Mesh(new THREE.CylinderGeometry(0.073, 0.073, thickness, 48), m.brass);
  edge.rotation.x = Math.PI / 2;
  const faceGeometry = new THREE.CircleGeometry(0.07, 48);
  const front = placeAt(new THREE.Mesh(faceGeometry, faces[start]), 0, 0, thickness / 2 + 0.0005);
  const back = placeAt(new THREE.Mesh(faceGeometry, faces[start]), 0, 0, -thickness / 2 - 0.0005);
  back.rotation.y = Math.PI;
  coin.add(edge, front, back);
  group.add(coin);

  let shown = start;
  let wanted = start;
  let next: DialSymbol | undefined;
  let direction = 1;
  let progress = 0;
  return {
    group,
    show(symbol: DialSymbol) {
      wanted = symbol;
    },
    animate(elapsed: number) {
      if (!next) {
        if (wanted === shown) return;
        next = wanted;
        back.material = faces[next];
        const steps = (SYMBOLS.indexOf(next) - SYMBOLS.indexOf(shown) + SYMBOLS.length) % SYMBOLS.length;
        direction = steps <= SYMBOLS.length / 2 ? 1 : -1;
      }
      progress = Math.min(1, progress + elapsed / FLIP_SECONDS);
      coin.rotation.y = direction * Math.PI * easeInOut(progress);
      if (progress < 1) return;
      // The flip is over: the new symbol becomes the front, ready for another turn.
      shown = next;
      next = undefined;
      progress = 0;
      front.material = faces[shown];
      coin.rotation.y = 0;
    },
  };
}

export function createCabinet(content: GameContent, dials: readonly DialSymbol[], m: Materials) {
  const group = new THREE.Group();
  const { width, height, depth, legHeight } = CASE;
  for (const x of [-1, 1]) for (const z of [-1, 1]) {
    const leg = createBox(0.055, legHeight, 0.055, m.brass);
    group.add(placeAt(leg, x * (width / 2 - 0.08), legHeight / 2, z * (depth / 2 - 0.07)));
  }
  group.add(createCase(m));
  group.add(placeAt(createBox(width + 0.012, 0.014, depth + 0.012, m.brass), 0, legHeight + 0.045, 0));
  // Stepped top
  const top = legHeight + height;
  group.add(placeAt(createBox(width - 0.12, 0.05, depth - 0.07, m.lacquer, 0.01), 0, top + 0.025, 0));
  group.add(placeAt(createBox(width - 0.24, 0.05, depth - 0.14, m.lacquer, 0.01), 0, top + 0.075, 0));
  group.add(placeAt(createBox(width - 0.115, 0.007, depth - 0.065, m.brass), 0, top + 0.05, 0));

  const hinges = createDoors(m);
  group.add(hinges.left, hinges.right);

  // Brass plate above the doors, with the dials
  group.add(placeAt(createBox(DOORS.width, 0.2, 0.012, m.dullBrass, 0.004), 0, PLATE_Y, FRONT_Z + 0.003));
  const faces = createDialFaces();
  const center = (dials.length - 1) / 2;
  const dialObjects = dials.map((symbol, i) => {
    const dial = createDial(symbol, faces, m);
    group.add(placeAt(dial.group, (i - center) * DIAL_SPACING, PLATE_Y, FRONT_Z + 0.0095));
    return dial;
  });

  // Inside: one glass per guest, in the order they are served
  group.add(placeAt(createBox(DOORS.width - 0.1, 0.09, 0.2, m.marble, 0.006), 0, DOORS.bottom + 0.045, -0.02));
  content.service.forEach(({ liqueur }, i) => {
    group.add(placeAt(createLiqueurGlass(liqueur, m), (i - center) * 0.19, DOORS.bottom + 0.09, 0));
  });
  // It exists from the start, switched off: adding a light later would freeze the game
  // for a moment, because every material has to be prepared again.
  const insideLight = new THREE.PointLight('#ffc88f', 0, 1.1, 2);
  group.add(placeAt(insideLight, 0, DOORS.bottom + DOORS.height - 0.08, 0.08));

  let opening = false;
  let openness = 0;
  return {
    group,
    dials: dialObjects.map((dial) => dial.group),
    showDials(symbols: readonly DialSymbol[]) {
      symbols.forEach((symbol, i) => dialObjects[i]?.show(symbol));
    },
    open() {
      opening = true;
    },
    /** True once the doors have stopped moving. */
    get isOpen() {
      return openness === 1;
    },
    /** Returns true while the doors move: their shadows must then be computed again. */
    animate(elapsed: number): boolean {
      for (const dial of dialObjects) dial.animate(elapsed);
      if (!opening || openness === 1) return false;
      openness = Math.min(1, openness + elapsed / OPENING_SECONDS);
      const eased = easeInOut(openness);
      hinges.left.rotation.y = -OPEN_ANGLE * eased;
      hinges.right.rotation.y = OPEN_ANGLE * eased;
      insideLight.intensity = INSIDE_LIGHT * eased;
      return true;
    },
  };
}

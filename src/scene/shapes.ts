// Small building helpers shared by the room and the furniture.
// Unit: meter. Axes: x to the right, y up, z towards the players.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export function placeAt<T extends THREE.Object3D>(object: T, x: number, y: number, z: number): T {
  object.position.set(x, y, z);
  return object;
}

export function createSolid(geometry: THREE.BufferGeometry, material: THREE.Material): THREE.Mesh {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/** Box whose texture keeps the same scale everywhere, with the grain along its length. */
export function createBox(width: number, height: number, depth: number, material: THREE.Material, radius = 0): THREE.Mesh {
  const geometry =
    radius > 0 ? new RoundedBoxGeometry(width, height, depth, 3, radius) : new THREE.BoxGeometry(width, height, depth);
  const positions = geometry.getAttribute('position');
  const normals = geometry.getAttribute('normal');
  const uvs = geometry.getAttribute('uv');
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < positions.count; i++) {
    v.fromBufferAttribute(positions, i);
    n.fromBufferAttribute(normals, i);
    const nx = Math.abs(n.x);
    const ny = Math.abs(n.y);
    const nz = Math.abs(n.z);
    let [a, b, sizeA, sizeB] = [v.x, v.y, width, height];
    if (nx > ny && nx > nz) [a, b, sizeA, sizeB] = [v.z, v.y, depth, height];
    else if (ny > nz) [a, b, sizeA, sizeB] = [v.x, v.z, width, depth];
    if (sizeA < sizeB) [a, b] = [b, a];
    uvs.setXY(i, a / 1.6, b / 0.4);
  }
  return createSolid(geometry, material);
}

/** Cross-section made of points: [distance, height]. */
export type Profile = readonly (readonly [number, number])[];

/**
 * Rectangular molded frame in the xy plane, with mitered corners.
 * Profile points are [distance from the outer edge, projection].
 */
export function createMolding(width: number, height: number, profile: Profile, material: THREE.Material): THREE.Mesh {
  const positions: number[] = [];
  const uvs: number[] = [];
  const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const;
  for (let i = 0; i + 1 < profile.length; i++) {
    const [d0, z0] = profile[i] ?? [0, 0];
    const [d1, z1] = profile[i + 1] ?? [0, 0];
    corners.forEach(([ax, ay], c) => {
      const [bx, by] = corners[(c + 1) % 4] ?? [0, 0];
      const corner = (sx: number, sy: number, d: number, z: number) => [sx * (width / 2 - d), sy * (height / 2 - d), z];
      const A = corner(ax, ay, d0, z0);
      const B = corner(bx, by, d0, z0);
      const C = corner(bx, by, d1, z1);
      const D = corner(ax, ay, d1, z1);
      positions.push(...A, ...B, ...C, ...A, ...C, ...D);
      const length = (c % 2 === 0 ? width : height) / 1.6;
      uvs.push(0, d0 / 0.4, length, d0 / 0.4, length, d1 / 0.4, 0, d0 / 0.4, length, d1 / 0.4, 0, d1 / 0.4);
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  return createSolid(geometry, material);
}

/** Superellipsoid: between a ball (roundness 1) and a box (roundness 0). Ideal for cushions. */
export function createCushion(width: number, height: number, depth: number, roundness: number, material: THREE.Material): THREE.Mesh {
  const geometry = new THREE.SphereGeometry(1, 40, 28);
  const positions = geometry.getAttribute('position');
  const curve = (v: number) => Math.sign(v) * Math.abs(v) ** roundness;
  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(
      i,
      (curve(positions.getX(i)) * width) / 2,
      (curve(positions.getY(i)) * height) / 2,
      (curve(positions.getZ(i)) * depth) / 2,
    );
  }
  geometry.computeVertexNormals();
  return createSolid(geometry, material);
}

/** Turned piece: a [radius, height] profile spun around the vertical axis. */
export function createTurned(profile: Profile, material: THREE.Material, sides = 48): THREE.Mesh {
  return createSolid(
    new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), sides),
    material,
  );
}

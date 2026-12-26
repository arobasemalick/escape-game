// Tall window onto the night. The rain is computed by a "shader": a small
// program that the graphics card runs for every pixel.
import * as THREE from 'three';
import type { Materials } from './materials.ts';
import { createBox, createSolid, placeAt } from './shapes.ts';

const rainShader = /* glsl */ `
  uniform float time;
  varying vec2 vUv;

  float random(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

  // The blurry garden: night-blue sky and a few distant lights.
  vec3 outside(vec2 p) {
    vec3 c = mix(vec3(0.012, 0.028, 0.04), vec3(0.05, 0.105, 0.15), smoothstep(0.1, 1.0, p.y));
    float hedge = 0.3 + 0.05 * sin(p.x * 9.0) + 0.03 * sin(p.x * 23.0 + 1.0);
    c *= mix(0.3, 1.0, smoothstep(hedge - 0.06, hedge + 0.08, p.y));
    for (int i = 0; i < 7; i++) {
      float k = float(i);
      vec2 o = vec2(random(vec2(k, 1.0)), 0.24 + 0.3 * random(vec2(k, 2.0)));
      float d = length((p - o) * vec2(1.0, 2.0));
      float r = 0.03 + 0.05 * random(vec2(k, 3.0));
      c += vec3(0.55, 0.32, 0.12) * 0.6 * smoothstep(r * 1.3, 0.0, d);
    }
    return c;
  }

  // Drops on a grid: some slide down, the others stay put.
  vec3 drops(vec2 p, float scale, float speed) {
    vec2 q = p * vec2(scale, scale * 0.9);
    float col = floor(q.x);
    q.y += time * speed * (0.4 + random(vec2(col, 9.0))) + random(vec2(col, 4.0)) * 10.0;
    vec2 id = floor(q);
    vec2 f = fract(q) - 0.5;
    vec2 center = (vec2(random(id), random(id + 7.0)) - 0.5) * 0.6;
    vec2 d = (f - center) * vec2(1.0, 0.7);
    float size = 0.05 + 0.13 * random(id + 3.0);
    float present = step(0.45, random(id + 5.0));
    float drop = smoothstep(size, size * 0.5, length(d)) * present;
    float trail = smoothstep(size * 0.6, 0.0, abs(d.x)) * step(center.y, f.y)
      * smoothstep(0.5, center.y, f.y) * present * step(0.01, speed) * 0.35;
    return vec3(d * drop * 5.0, drop + trail);
  }

  void main() {
    vec2 p = vUv * vec2(1.0, 2.0);
    vec3 g = drops(p, 16.0, 0.0) + drops(p, 26.0, 0.0) + drops(p, 11.0, 0.55);
    vec3 c = outside(clamp(vUv - g.xy * 0.35, 0.0, 1.0));
    c += vec3(0.09, 0.14, 0.17) * g.z * 0.45;
    gl_FragColor = vec4(c * 0.6, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createCurtain(height: number, width: number, material: THREE.Material): THREE.Mesh {
  const geometry = new THREE.PlaneGeometry(width, height, 90, 24);
  const positions = geometry.getAttribute('position');
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const v = positions.getY(i) / height + 0.5;
    const folds = Math.sin((x / width) * Math.PI * 11) * 0.036 + Math.sin((x / width) * Math.PI * 27) * 0.006;
    positions.setX(i, x * (0.86 + 0.14 * (1 - v)));
    positions.setZ(i, folds * (1.15 - 0.3 * v));
  }
  geometry.computeVertexNormals();
  return createSolid(geometry, material);
}

export function createWindow(m: Materials, width: number, height: number) {
  const group = new THREE.Group();
  const uniforms = { time: { value: 0 } };
  const pane = new THREE.Mesh(
    new THREE.PlaneGeometry(width, height),
    new THREE.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: rainShader,
    }),
  );
  group.add(placeAt(pane, 0, height / 2, 0));

  // Joinery: stiles, rails, and an Art Deco sunburst in the transom.
  const bar = 0.035;
  for (const x of [-width / 2, 0, width / 2]) {
    group.add(placeAt(createBox(bar * 1.4, height, 0.06, m.paneling), x, height / 2, 0.02));
  }
  const transom = height * 0.76;
  for (const y of [0, height * 0.25, height * 0.5, transom, height]) {
    group.add(placeAt(createBox(width, y === transom ? bar * 1.6 : bar, 0.05, m.paneling), 0, y, 0.02));
  }
  for (const angle of [-0.9, -0.45, 0.45, 0.9]) {
    const length = Math.min((height - transom) / Math.cos(angle), width / 2 / Math.abs(Math.sin(angle)));
    const ray = createBox(0.016, length, 0.03, m.dullBrass);
    ray.rotation.z = -angle;
    group.add(placeAt(ray, (Math.sin(angle) * length) / 2, transom + (Math.cos(angle) * length) / 2, 0.02));
  }

  // Curtains and rod
  const curtainHeight = height + 0.28;
  for (const side of [-1, 1]) {
    const curtain = createCurtain(curtainHeight, 0.42, m.burgundyVelvet);
    group.add(placeAt(curtain, side * (width / 2 + 0.06), curtainHeight / 2 - 0.1, 0.14));
    const finial = createSolid(new THREE.SphereGeometry(0.035, 24, 16), m.brass);
    group.add(placeAt(finial, side * (width / 2 + 0.3), height + 0.17, 0.14));
  }
  const rod = createSolid(new THREE.CylinderGeometry(0.016, 0.016, width + 0.6, 16), m.brass);
  rod.rotation.z = Math.PI / 2;
  group.add(placeAt(rod, 0, height + 0.17, 0.14));

  return {
    group,
    animate: (seconds: number) => {
      uniforms.time.value = seconds;
    },
  };
}

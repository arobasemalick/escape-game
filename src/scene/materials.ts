// A material describes how a surface reacts to light:
//  - roughness: 0 = mirror, 1 = matte;
//  - metalness: 1 = metal, whose color tints its reflections;
//  - clearcoat: a layer of varnish on top;
//  - sheen: the soft glow of velvet at grazing angles.
import * as THREE from 'three';
import { SYMBOL_PATHS } from '../art/icons.ts';
import { SYMBOLS, type DialSymbol, type Liqueur } from '../game/content.ts';
import {
  fanPattern,
  liqueurGradient,
  marblePattern,
  noisePattern,
  parquetPattern,
  rugPattern,
  symbolPattern,
  wallpaperPattern,
  woodPattern,
} from './patterns.ts';

export function createMaterials() {
  const fans = fanPattern();
  const noise = noisePattern();
  noise.repeat.set(6, 6);
  const wallpaper = wallpaperPattern();
  wallpaper.repeat.set(1, 512 / 300); // the tile is wider than it is tall

  const velvet = (color: string, sheenColor: string) =>
    new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.85,
      sheen: 1,
      sheenColor,
      sheenRoughness: 0.4,
      bumpMap: noise,
      bumpScale: 0.4,
    });

  return {
    brass: new THREE.MeshStandardMaterial({ color: '#d0a055', metalness: 1, roughness: 0.27 }),
    dullBrass: new THREE.MeshStandardMaterial({ color: '#a87c40', metalness: 1, roughness: 0.42 }),
    mahogany: new THREE.MeshPhysicalMaterial({
      map: woodPattern('#4a2415', 5),
      roughness: 0.5,
      clearcoat: 0.6,
      clearcoatRoughness: 0.28,
    }),
    lacquer: new THREE.MeshPhysicalMaterial({
      color: '#070808',
      roughness: 0.35,
      clearcoat: 1,
      clearcoatRoughness: 0.08,
    }),
    paneling: new THREE.MeshStandardMaterial({ color: '#0c2f27', roughness: 0.5 }),
    wallpaper: new THREE.MeshStandardMaterial({
      color: '#0a4536',
      roughness: 1,
      metalness: 0,
      roughnessMap: wallpaper,
    }),
    ceiling: new THREE.MeshStandardMaterial({ color: '#1a1713', roughness: 0.9 }),
    parquet: new THREE.MeshPhysicalMaterial({
      map: parquetPattern(),
      roughness: 0.42,
      clearcoat: 0.35,
      clearcoatRoughness: 0.25,
    }),
    rug: new THREE.MeshStandardMaterial({ map: rugPattern(), roughness: 1, bumpMap: noise, bumpScale: 1 }),
    fans: new THREE.MeshStandardMaterial({
      map: fans.color,
      roughnessMap: fans.surface,
      metalnessMap: fans.surface,
      roughness: 1,
      metalness: 1,
    }),
    marble: new THREE.MeshPhysicalMaterial({
      map: marblePattern(),
      roughness: 0.25,
      clearcoat: 1,
      clearcoatRoughness: 0.06,
    }),
    mustardVelvet: velvet('#b98f04', '#ffdc66'),
    burgundyVelvet: velvet('#4a0c17', '#b04a58'),
    leaf: new THREE.MeshPhysicalMaterial({
      color: '#2a6335',
      roughness: 0.45,
      clearcoat: 0.3,
      side: THREE.DoubleSide,
    }),
    // Black on the outside, gold on the inside where the bulb lights it.
    shadeOutside: new THREE.MeshStandardMaterial({ color: '#0a0a0a', roughness: 0.6 }),
    shadeInside: new THREE.MeshStandardMaterial({
      color: '#d9a04a',
      roughness: 0.6,
      emissive: '#ffb050',
      emissiveIntensity: 1.2,
      side: THREE.BackSide,
    }),
    shadeFabric: new THREE.MeshStandardMaterial({
      color: '#c99a58',
      emissive: '#ffa64d',
      emissiveIntensity: 0.8,
      roughness: 0.9,
      side: THREE.DoubleSide,
    }),
  };
}

export type Materials = ReturnType<typeof createMaterials>;

/**
 * Adds a few lines to the shader of an existing material. "facing" is 1 where the
 * surface faces the camera and 0 at its edges, which is what gives glass its volume.
 */
function varyWithAngle(material: THREE.MeshPhysicalMaterial, glsl: string): THREE.MeshPhysicalMaterial {
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <emissivemap_fragment>',
      `#include <emissivemap_fragment>
      float facing = abs(dot(normalize(vViewPosition), normal));
      ${glsl}`,
    );
  };
  material.customProgramCacheKey = () => glsl;
  return material;
}

/** Simple glass: clear when seen head-on, visible at the edges, without costly refraction. */
export function createGlass(): THREE.MeshPhysicalMaterial {
  return varyWithAngle(
    new THREE.MeshPhysicalMaterial({
      color: '#cfe0d8',
      roughness: 0.03,
      clearcoat: 1,
      transparent: true,
      opacity: 0.5,
      depthWrite: false,
      envMapIntensity: 1.6,
      flatShading: true,
    }),
    'diffuseColor.a *= mix(1.0, 0.12, smoothstep(0.0, 0.85, facing));',
  );
}

const LIQUEUR_LOOKS: Record<Liqueur, { readonly color: string; readonly opacity: number }> = {
  green: { color: '#0f6b33', opacity: 0.92 },
  amber: { color: '#c4620a', opacity: 0.92 },
  red: { color: '#8c0d14', opacity: 0.92 },
  blue: { color: '#123f8f', opacity: 0.92 },
  violet: { color: '#54207a', opacity: 0.92 },
  clear: { color: '#8fa09a', opacity: 0.4 },
};

const liqueurGlow = liqueurGradient();

/** Liqueur: bright in the center and at the bottom, dark at the edges, as if lit from behind. */
export function createLiqueur(liqueur: Liqueur): THREE.MeshPhysicalMaterial {
  const { color, opacity } = LIQUEUR_LOOKS[liqueur];
  return varyWithAngle(
    new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(color).multiplyScalar(0.3),
      roughness: 0.06,
      clearcoat: 1,
      emissive: color,
      emissiveMap: liqueurGlow,
      emissiveIntensity: 2.4,
      transparent: true,
      opacity,
    }),
    'totalEmissiveRadiance *= mix(0.12, 1.0, pow(facing, 2.2));',
  );
}

/** Enamel faces of the dials. They glow faintly, so the symbols stay readable from the sofa. */
export function createDialFaces(): Record<DialSymbol, THREE.MeshPhysicalMaterial> {
  const createFace = (symbol: DialSymbol) => {
    const pattern = symbolPattern(SYMBOL_PATHS[symbol]);
    return new THREE.MeshPhysicalMaterial({
      map: pattern,
      emissive: '#ffffff',
      emissiveMap: pattern,
      emissiveIntensity: 0.3,
      roughness: 0.4,
      clearcoat: 0.6,
      clearcoatRoughness: 0.15,
    });
  };
  return Object.fromEntries(SYMBOLS.map((symbol) => [symbol, createFace(symbol)])) as Record<
    DialSymbol,
    THREE.MeshPhysicalMaterial
  >;
}

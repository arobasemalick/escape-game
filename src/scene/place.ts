// A place of the game, in 3D. The stage (ui/scene-stage.ts) draws it without knowing what it contains.
import * as THREE from 'three';
import type { Campaign, CampaignAction, CampaignState } from '../game/campaign.ts';
import type { Hotspot } from '../ui/hotspots.ts';
import type { View } from './views.ts';

export interface PlaceControls {
  readonly dispatch: (action: CampaignAction) => void;
  /** Moves the camera to another view. */
  readonly go: (view: string) => void;
  /** To call when the zones change without any action: an object taken in hand, for example. */
  readonly refresh: () => void;
}

export interface Place {
  readonly scene: THREE.Scene;
  readonly views: Readonly<Record<string, View>>;
  /** The view of the whole place: the players start there, and come back to it. */
  readonly home: string;
  /** Displays the current values, and what earlier puzzles have opened. */
  show(state: CampaignState): void;
  hotspots(view: string, state: CampaignState): readonly Hotspot[];
  /** Shows what solving the current puzzle opens: from which view, and for how long. */
  celebrate(state: CampaignState): { readonly view: string; readonly seconds: number };
  /** Takes the current time and the time since the last image, in seconds. Returns true when shadows must be computed again. */
  animate(seconds: number, elapsed: number): boolean;
}

export type CreatePlace = (controls: PlaceControls) => Place;

/** Box to click, from its center and its size. */
export const createZone = (x: number, y: number, z: number, width: number, height: number, depth: number) =>
  new THREE.Box3(
    new THREE.Vector3(x - width / 2, y - height / 2, z - depth / 2),
    new THREE.Vector3(x + width / 2, y + height / 2, z + depth / 2),
  );

/** Box around a flat rectangle of an object, given in the coordinates of that object. */
export function createZoneOn(object: THREE.Object3D, x: number, y: number, width: number, height: number): THREE.Box3 {
  object.updateWorldMatrix(true, false);
  const corners = [-1, 1].flatMap((sx) => [-1, 1].map((sy) => object.localToWorld(new THREE.Vector3(x + (sx * width) / 2, y + (sy * height) / 2, 0))));
  return new THREE.Box3().setFromPoints(corners);
}

/** Goes towards a value quickly at first, then gently, whatever the number of images per second. */
export function approach(from: number, to: number, elapsed: number, speed = 9): number {
  const next = to + (from - to) * Math.exp(-speed * elapsed);
  return Math.abs(next - to) < 0.0005 ? to : next;
}

export const isSolved = (state: CampaignState, puzzle: number) =>
  state.puzzle > puzzle || (state.puzzle === puzzle && state.phase !== 'playing');

/** Values to display for a puzzle: the current ones, its solution once it is behind, nothing before it starts. */
export function valuesAt(state: CampaignState, campaign: Campaign, puzzle: number): CampaignState['values'] | undefined {
  if (state.puzzle < puzzle) return undefined;
  return state.puzzle > puzzle ? campaign[puzzle]?.solution : state.values;
}

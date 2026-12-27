// A place of the game, in 3D. The stage (ui/scene-stage.ts) draws it without knowing what it contains.
import type * as THREE from 'three';
import type { CampaignAction, CampaignState } from '../game/campaign.ts';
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

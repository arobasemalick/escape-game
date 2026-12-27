// The stage of the real game: draws the place of the current puzzle, and lets the players click in it.
import type { Campaign, CampaignState } from '../game/campaign.ts';
import type { CreatePlace, Place } from '../scene/place.ts';
import { captureReflections, createRenderer, fitToWindow } from '../scene/renderer.ts';
import { createCameraRig } from '../scene/views.ts';
import { MESSAGES } from '../text/messages.ts';
import { createHotspotLayer } from './hotspots.ts';
import type { CreateStage } from './stage.ts';

type PlaceNumber = Campaign[number]['place'];

/** Fonts used by textures: a canvas does not wait for them, and would use another one. */
const FONTS = ["400 40px 'Limelight'", "600 40px 'Josefin Sans'"];

export function sceneStage(campaign: Campaign, places: Partial<Record<PlaceNumber, CreatePlace>>): CreateStage {
  return async (root, dispatch) => {
    await Promise.all(FONTS.map((font) => document.fonts.load(font)));
    root.innerHTML = '<canvas id="scene"></canvas><div id="hotspots"></div><p id="caption"></p><button id="back" type="button" hidden></button>';
    const find = <T extends HTMLElement>(selector: string): T => {
      const element = root.querySelector<T>(selector);
      if (!element) throw new Error(`Missing stage element: ${selector}`);
      return element;
    };
    const [layer, caption, back] = [find('#hotspots'), find('#caption'), find('#back')];
    back.textContent = MESSAGES.back;
    const renderer = createRenderer(find<HTMLCanvasElement>('#scene'));
    const hotspots = createHotspotLayer(layer, caption);

    let current: { readonly number: PlaceNumber; readonly place: Place; readonly rig: ReturnType<typeof createCameraRig> } | undefined;
    let state: CampaignState | undefined;
    let isActive = false;
    /** True while the camera moves: nothing can be clicked. */
    let isMoving = false;

    function go(view: string) {
      if (!current || view === current.rig.view) return;
      isMoving = true;
      current.rig.go(view);
      refresh();
    }

    function refresh() {
      if (!current || !state) return;
      const { place, rig } = current;
      const canAct = isActive && !isMoving;
      if (canAct) hotspots.show(place.hotspots(rig.view, state), rig.camera);
      else hotspots.clear();
      back.hidden = !canAct || rig.view === place.home;
    }

    /** Places are heavy: only the current one exists. */
    function enter(number: PlaceNumber) {
      if (current?.number === number) return;
      current = undefined;
      hotspots.clear();
      const create = places[number];
      if (!create) return;
      const place = create({ dispatch, go, refresh });
      const rig = createCameraRig(place.views, place.home);
      captureReflections(renderer, place.scene);
      fitToWindow(renderer, rig.camera);
      isMoving = false;
      current = { number, place, rig };
    }

    const goBack = () => {
      if (!current || !isActive || isMoving) return;
      const { place, rig } = current;
      go(place.views[rig.view]?.parent ?? place.home);
    };
    back.addEventListener('click', goBack);
    window.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') goBack();
    });
    window.addEventListener('resize', () => {
      if (!current) return;
      fitToWindow(renderer, current.rig.camera);
      hotspots.position(current.rig.camera);
    });

    let previous = performance.now();
    renderer.setAnimationLoop((ms: number) => {
      // After a pause (hidden tab), animations resume where they were instead of jumping to their end.
      const elapsed = Math.min(Math.max(ms - previous, 0), 100) / 1000;
      previous = ms;
      if (!current) return;
      const { place, rig } = current;
      if (rig.animate(elapsed)) {
        isMoving = false;
        refresh();
      }
      if (place.animate(ms / 1000, elapsed)) renderer.shadowMap.needsUpdate = true;
      renderer.render(place.scene, rig.camera);
    });

    return {
      show(next) {
        const isNewPuzzle = state !== undefined && state.puzzle !== next.puzzle;
        state = next;
        enter(campaign[next.puzzle]?.place ?? 1);
        current?.place.show(next);
        renderer.shadowMap.needsUpdate = true;
        // A new puzzle is looked for from the view of the whole place.
        if (isNewPuzzle && current) go(current.place.home);
        refresh();
      },
      setActive(active) {
        if (active === isActive) return;
        isActive = active;
        refresh();
      },
      async celebrate(solved) {
        if (!current) return;
        const { view, seconds } = current.place.celebrate(solved);
        go(view);
        await new Promise((resolve) => setTimeout(resolve, seconds * 1000));
      },
    };
  };
}

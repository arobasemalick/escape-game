// Clickable zones: invisible HTML elements laid over the 3D objects.
// The browser then handles the cursor, hovering and clicks, and zones can be larger than objects.
import * as THREE from 'three';

export interface Hotspot {
  /** The box to cover, in the scene's coordinates. */
  readonly box: THREE.Box3;
  /** Read by assistive technologies and by tests. */
  readonly label: string;
  /** Text shown at the bottom of the screen while hovering. */
  readonly caption?: string;
  readonly arrow?: 'left' | 'right';
  /** Large arrow, visible without hovering: it leads to another view. */
  readonly isTurn?: boolean;
  /** Without an action, the zone only reacts to hovering. */
  readonly onClick?: () => void;
}

/** Smallest rectangle of the screen that contains the box, in fractions of its width and height. */
function projectBox({ min, max }: THREE.Box3, camera: THREE.Camera) {
  const rectangle = new THREE.Box2();
  for (const x of [min.x, max.x]) for (const y of [min.y, max.y]) for (const z of [min.z, max.z]) {
    const corner = new THREE.Vector3(x, y, z).project(camera);
    rectangle.expandByPoint(new THREE.Vector2((corner.x + 1) / 2, (1 - corner.y) / 2));
  }
  return rectangle;
}

export function createHotspotLayer(layer: HTMLElement, caption: HTMLElement) {
  let current: { readonly element: HTMLElement; readonly box: THREE.Box3 }[] = [];

  const setCaption = (text = '') => {
    caption.textContent = text;
  };

  function position(camera: THREE.Camera) {
    for (const { element, box } of current) {
      const { min, max } = projectBox(box, camera);
      element.style.left = `${min.x * 100}%`;
      element.style.top = `${min.y * 100}%`;
      element.style.width = `${(max.x - min.x) * 100}%`;
      element.style.height = `${(max.y - min.y) * 100}%`;
    }
  }

  return {
    position,
    clear() {
      current = [];
      layer.replaceChildren();
      setCaption();
    },
    show(hotspots: readonly Hotspot[], camera: THREE.Camera) {
      setCaption();
      current = hotspots.map(({ box, label, caption: text, arrow, isTurn, onClick }) => {
        const element = document.createElement(onClick ? 'button' : 'div');
        element.className = 'hotspot';
        element.ariaLabel = label;
        if (arrow) element.dataset.arrow = arrow;
        if (isTurn) element.dataset.turn = '';
        if (element instanceof HTMLButtonElement) element.type = 'button';
        else element.role = 'img';
        if (onClick) element.addEventListener('click', onClick);
        if (text) {
          element.addEventListener('pointerenter', () => setCaption(text));
          element.addEventListener('pointerleave', () => setCaption());
        }
        return { element, box };
      });
      position(camera);
      layer.replaceChildren(...current.map(({ element }) => element));
    },
  };
}

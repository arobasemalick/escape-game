// A flat stage for the demonstration: one button per slot, over a picture of the prototype.
import backdrop from '../../docs/prototype.jpg';
import { DEMO_STORY } from '../game/demo.ts';
import type { CreateStage } from './stage.ts';

export const createDemoStage: CreateStage = (root, dispatch) => {
  root.style.backgroundImage = `url(${backdrop})`;
  root.className = 'demo';
  return Promise.resolve({
    show({ puzzle, values }) {
      const slots = DEMO_STORY.campaign[puzzle]?.slots ?? [];
      root.replaceChildren(...slots.map(({ options }, slot) => {
        const button = document.createElement('button');
        const value = values[slot];
        button.type = 'button';
        button.className = 'demo-slot';
        button.dataset.value = value ?? '';
        button.textContent = value ?? '…';
        button.addEventListener('click', () => {
          const next = options[(value === undefined ? 0 : options.indexOf(value) + 1) % options.length];
          if (next !== undefined) dispatch({ type: 'set', slot, value: next });
        });
        return button;
      }));
    },
    setActive(isActive) {
      root.inert = !isActive;
    },
    celebrate: () => Promise.resolve(),
  });
};

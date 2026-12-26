// Icons drawn as SVG paths in a 100 × 100 square, filled with the "evenodd" rule
// (an outline drawn inside another one makes a hole).
import type { DialSymbol, Stopper } from '../game/content.ts';

type Point = readonly [number, number];

const polygon = (points: readonly Point[]) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}Z`;

const circle = (x: number, y: number, r: number) =>
  `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

const polar = (angle: number, r: number, x = 50, y = 50): Point => [x + Math.sin(angle) * r, y - Math.cos(angle) * r];

const star = polygon(
  Array.from({ length: 10 }, (_, i) => polar((i * Math.PI) / 5, i % 2 === 0 ? 46 : 18, 50, 53)),
);

const sun = [
  circle(50, 50, 19),
  ...Array.from({ length: 12 }, (_, i) => {
    const angle = (i * Math.PI) / 6;
    return polygon([polar(angle - 0.2, 25), polar(angle, 46), polar(angle + 0.2, 25)]);
  }),
].join('');

/** Five blades spread from a pivot at the bottom. */
const fan = [
  circle(50, 82, 7),
  ...Array.from({ length: 5 }, (_, i) => {
    const angle = (i - 2) * 0.46;
    return polygon([
      polar(angle - 0.12, 14, 50, 82), polar(angle - 0.19, 66, 50, 82), polar(angle, 72, 50, 82),
      polar(angle + 0.19, 66, 50, 82), polar(angle + 0.12, 14, 50, 82),
    ]);
  }),
].join('');

const wave = [18, 43, 68]
  .map((y) => `M6 ${y + 8}q11 -18 22 0t22 0t22 0t22 0v10q-11 18 -22 0t-22 0t-22 0t-22 0Z`)
  .join('');

const chevron = [12, 36, 60]
  .map((y) => polygon([[50, y], [88, y + 24], [88, y + 38], [50, y + 14], [12, y + 38], [12, y + 24]]))
  .join('');

/** Quill pen: a slim vane, notched like real barbs, on a long bare shaft. */
const feather = (() => {
  // u runs from the nib (0) to the tip (1), v is the distance from the shaft.
  const at = (u: number, v: number): Point => [14 + 70 * u + 0.77 * v, 96 - 90 * u + 0.6 * v];
  const right: Point[] = [
    at(0.27, 2), at(0.3, 13), at(0.44, 17), at(0.44, 8), at(0.5, 18), at(0.66, 19), at(0.66, 9), at(0.72, 18), at(0.88, 13),
    at(1.02, 0),
  ];
  const left: Point[] = [
    at(0.27, -2), at(0.36, -12), at(0.54, -16), at(0.54, -8), at(0.6, -16), at(0.78, -15), at(0.78, -7), at(0.84, -13), at(0.95, -8),
    at(1.02, 0),
  ];
  const inner = [at(0.9, 0)];
  return [
    polygon([...right, ...inner, at(0.3, 1.6)]),
    polygon([...left, ...inner, at(0.3, -1.6)]),
    polygon([at(0, 0), at(0.24, 3), at(0.24, -3)]),
  ].join('');
})();

export const SYMBOL_PATHS: Record<DialSymbol, string> = {
  moon: 'M64 8A43 43 0 1 0 64 92A48 48 0 0 1 64 8Z',
  star,
  sun,
  fan,
  wave,
  chevron,
  feather,
  diamond: `${polygon([[50, 4], [84, 50], [50, 96], [16, 50]])}${polygon([[50, 24], [69, 50], [50, 76], [31, 50]])}`,
};

/** Same outlines as the 3D stoppers in scene/furniture.ts. */
export const STOPPER_PATHS: Record<Stopper, string> = {
  ball: circle(50, 52, 36),
  cube: 'M18 20H82V84H18Z',
  pyramid: polygon([[50, 16], [94, 84], [6, 84]]),
  ring: circle(50, 50, 40) + circle(50, 50, 25),
  needle: polygon([[50, 4], [59, 20], [63, 96], [37, 96], [41, 20]]),
  clover: `${circle(50, 27, 21)}${circle(26, 61, 21)}${circle(74, 61, 21)}${polygon([[50, 60], [59, 97], [41, 97]])}`,
  crown: polygon([[24, 88], [76, 88], [93, 26], [69, 54], [50, 14], [31, 54], [7, 26]]),
  hourglass: polygon([[18, 8], [82, 8], [82, 16], [55, 50], [82, 84], [82, 92], [18, 92], [18, 84], [45, 50], [18, 16]]),
};

// Draws the QR code that leads a phone to the notebooks. The drawing library stays out of the game.
// It always gives the published address: a phone cannot open the "localhost" of another computer.
import { toString } from 'qrcode';
import type { Plugin } from 'vite';
import { NOTEBOOKS_PAGE } from './site.ts';

const NAME = 'virtual:notebooks-qr';
const ID = `\0${NAME}`;

export function notebooksQr(): Plugin {
  return {
    name: 'notebooks-qr',
    resolveId: (source) => (source === NAME ? ID : null),
    async load(id) {
      if (id !== ID) return null;
      const svg = await toString(NOTEBOOKS_PAGE, { type: 'svg', margin: 2, color: { dark: '#0a2a22', light: '#f3e6cb' } });
      return `export default ${JSON.stringify(svg)};`;
    },
  };
}

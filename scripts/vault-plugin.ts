// Lets the page import the secret game straight from the encoded files: nothing readable is written to the disk.
// The secret files behave as if they were in vault/open/, so their imports work the same way when it exists.
import { dirname, join, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';
import { OPEN, readSecretFile } from './vault.ts';

const ENTRY = join(OPEN, 'game.ts');
const isSecret = (path: string) => dirname(path) === OPEN;

export function secretGame(): Plugin {
  let root = '';
  return {
    name: 'secret-game',
    enforce: 'pre',
    // Vite looks for libraries by reading files from the disk, where the secret ones may not be.
    config: () => ({ optimizeDeps: { exclude: ['virtual:secret-game'] } }),
    configResolved(config) {
      root = config.root;
    },
    resolveId(source, importer) {
      if (source === 'virtual:secret-game') return ENTRY;
      // The browser asks for "/vault/open/…", relative to the root of the project.
      const fromRoot = join(root, source);
      if (source.startsWith('/') && isSecret(fromRoot)) return fromRoot;
      if (isSecret(source)) return source;
      if (!importer || !isSecret(importer) || !source.startsWith('.')) return null;
      // The folder may not exist: Vite cannot follow relative imports from there by itself.
      return resolve(OPEN, source);
    },
    async load(id) {
      if (!isSecret(id)) return null;
      return readSecretFile(relative(OPEN, id)).catch(() => {
        throw new Error('A file is missing from the vault');
      });
    },
  };
}

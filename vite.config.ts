import { defineConfig } from 'vitest/config';
import { notebooksQr } from './scripts/qr-plugin.ts';
import { SITE } from './scripts/site.ts';
import { secretGame } from './scripts/vault-plugin.ts';

export default defineConfig(({ mode, command, isPreview }) => ({
  // The published game lives under the name of the repository. Development stays at the root.
  base: command === 'build' || isPreview ? SITE.base : '/',
  // A missing file is an error, as on GitHub Pages, instead of the home page.
  appType: 'mpa',
  // Playwright's server has its own cache, so it can run next to "npm run dev" without disturbing it.
  plugins: [secretGame(), notebooksQr()],
  cacheDir: mode === 'e2e' ? 'node_modules/.vite-e2e' : 'node_modules/.vite',
  server: { port: 5173, strictPort: true },
  // Three pages: the whole game, the notebooks to download, and the prototype.
  build: {
    rollupOptions: { input: ['index.html', 'notebooks.html', 'prototype.html'] },
    // The licence of each library must come with its code.
    license: { fileName: 'licenses.md' },
  },
  test: { include: ['tests/**/*.test.ts'] },
}));

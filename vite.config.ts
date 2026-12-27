import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  // Playwright's server has its own cache, so it can run next to "npm run dev" without disturbing it.
  cacheDir: mode === 'e2e' ? 'node_modules/.vite-e2e' : 'node_modules/.vite',
  server: { port: 5173, strictPort: true },
  // Two pages: the prototype, and the whole game.
  build: { rollupOptions: { input: ['index.html', 'game.html'] } },
  test: { include: ['tests/**/*.test.ts'] },
}));

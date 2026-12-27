import { defineConfig } from 'vitest/config';

export default defineConfig(({ mode }) => ({
  // Playwright's server has its own cache, so it can run next to "npm run dev" without disturbing it.
  cacheDir: mode === 'e2e' ? 'node_modules/.vite-e2e' : 'node_modules/.vite',
  server: { port: 5173, strictPort: true },
  test: { include: ['tests/**/*.test.ts'] },
}));

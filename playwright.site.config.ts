// Tests the files that will be published, under the same path as on GitHub Pages.
//   npm run build:site && npm run test:site
//   SITE_URL=https://… npm run test:site      the site that is already online
import { defineConfig } from '@playwright/test';
import { CHROMIUM } from './scripts/chromium.ts';
import { SITE } from './scripts/site.ts';

// Same precaution as in playwright.config.ts: a failure must leave nothing that shows the game.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';
const PORT = 5197;
const online = process.env.SITE_URL;
const local = `http://localhost:${PORT}${SITE.base}`;
/** GitHub's computers have no graphics card: the processor draws the 3D. */
const software = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];

export default defineConfig({
  testDir: 'tests/site',
  fullyParallel: true,
  // Drawing 3D with the processor takes all of it.
  workers: process.env.CI ? 2 : 4,
  timeout: process.env.CI ? 120_000 : 30_000,
  expect: { timeout: 15_000 },
  reporter: 'list',
  preserveOutput: 'never',
  use: {
    baseURL: online ?? local,
    viewport: { width: 1280, height: 720 },
    screenshot: 'off',
    video: 'off',
    trace: 'off',
    channel: CHROMIUM.channel,
    launchOptions: { args: process.env.CI ? software : CHROMIUM.args },
  },
  ...(online ? {} : { webServer: { command: `npx vite preview --port ${PORT} --strictPort`, url: local } }),
});

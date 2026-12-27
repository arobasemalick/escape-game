import { defineConfig } from '@playwright/test';

// Anti-spoiler: a failing test must not leave anything that shows the game.
// This variable turns off the description of the page that Playwright writes after a failure.
process.env.PLAYWRIGHT_NO_COPY_PROMPT = '1';

const PORT = 5198;

export default defineConfig({
  testDir: 'tests/e2e',
  fullyParallel: true,
  // One browser per test: they mostly wait, so this does not overload the computer.
  workers: 6,
  // Text only: the HTML report would keep a copy of every attachment.
  reporter: 'list',
  // Deletes the folder of each test, even when it fails.
  preserveOutput: 'never',
  use: {
    baseURL: `http://localhost:${PORT}`,
    viewport: { width: 1280, height: 720 },
    screenshot: 'off',
    video: 'off',
    trace: 'off',
    // Same options as in scripts/screenshots.ts: the graphics card computes the image.
    channel: 'chromium',
    launchOptions: { args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan'] },
  },
  webServer: { command: `npx vite --mode e2e --port ${PORT} --strictPort`, url: `http://localhost:${PORT}` },
});

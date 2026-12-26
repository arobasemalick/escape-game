// Takes a picture of each point of view and saves it in screenshots/ (npm run screenshots).
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { createServer } from 'vite';

const PORT = 5199;
const server = await createServer({ server: { port: PORT, strictPort: true }, logLevel: 'error' });
await server.listen();
await mkdir('screenshots', { recursive: true });
const browser = await chromium.launch({
  // Full Chromium with Vulkan: otherwise the processor computes the image, which is far slower.
  channel: 'chromium',
  args: ['--ignore-gpu-blocklist', '--enable-gpu', '--use-angle=vulkan', '--enable-features=Vulkan'],
});
try {
  await Promise.all(
    ['room', 'decanters'].map(async (view) => {
      const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
      page.on('console', (message) => {
        // Reading pixels back for a screenshot always triggers this harmless driver warning.
        if (message.text().includes('GPU stall due to ReadPixels')) return;
        if (message.type() === 'error' || message.type() === 'warning') console.log(`[${view}] ${message.text()}`);
      });
      page.on('pageerror', (error) => console.log(`[${view}] ${error.message}`));
      await page.goto(`http://localhost:${PORT}/?still&view=${view}`);
      await page.waitForSelector('body[data-ready]', { timeout: 60_000 });
      await page.screenshot({ path: `screenshots/${view}.png` });
      console.log(`screenshots/${view}.png`);
    }),
  );
} finally {
  await browser.close();
  await server.close();
}

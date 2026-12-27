// Prints the two notebooks of the example game to PDF in notebooks/ (npm run notebooks).
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { EXAMPLE_GAME } from '../src/game/example.ts';
import { PAGE, notebookFonts, notebookHtml } from './notebook-html.ts';

const fontCss = await notebookFonts();
await mkdir('notebooks', { recursive: true });
const browser = await chromium.launch();
try {
  for (const player of [1, 2] as const) {
    const page = await browser.newPage();
    await page.setContent(notebookHtml(EXAMPLE_GAME, player, fontCss));
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const overflowing = await page.evaluate(
      () => [...document.querySelectorAll('section')].filter((s) => s.scrollHeight > s.clientHeight).length,
    );
    if (overflowing > 0) throw new Error(`Notebook ${player}: ${overflowing} page(s) have too much text`);
    const path = `notebooks/example-player-${player}.pdf`;
    await page.pdf({ path, width: `${PAGE.widthMm}mm`, height: `${PAGE.heightMm}mm`, printBackground: true });
    console.log(path);
  }
} finally {
  await browser.close();
}

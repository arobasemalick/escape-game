// Prints the two notebooks of the example game to PDF in notebooks/ (npm run notebooks).
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from '@playwright/test';
import { EXAMPLE_GAME } from '../src/game/example.ts';
import { PAGE, notebookHtml } from './notebook-html.ts';

const require = createRequire(import.meta.url);

/** Embeds a font in the page, so that the PDF does not depend on fonts installed on this computer. */
async function fontFace(family: string, weight: number, file: string): Promise<string> {
  const data = await readFile(require.resolve(file), 'base64');
  return `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url(data:font/woff2;base64,${data}) format('woff2'); }`;
}

const fontCss = (
  await Promise.all([
    fontFace('Limelight', 400, '@fontsource/limelight/files/limelight-latin-400-normal.woff2'),
    fontFace('Josefin Sans', 400, '@fontsource/josefin-sans/files/josefin-sans-latin-400-normal.woff2'),
    fontFace('Josefin Sans', 600, '@fontsource/josefin-sans/files/josefin-sans-latin-600-normal.woff2'),
  ])
).join('\n');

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

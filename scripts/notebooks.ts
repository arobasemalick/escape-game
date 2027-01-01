// Prints two notebooks to PDF in notebooks/.
//   npm run notebooks           the example game
//   npm run notebooks -- game   the real game: secret content, do not open before playing
// A second word changes the folder: "npm run build:site" puts them in the published site.
import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import type { Player } from '../src/game/rules.ts';
import { EXAMPLE_GAME } from '../src/game/example.ts';
import { PAGE, notebookDocument, notebookFonts, notebookHtml } from './notebook-html.ts';
import { readVault } from './vault.ts';

const [, , name = 'example', folder = 'notebooks'] = process.argv;
if (name !== 'example' && name !== 'game') throw new Error('Choose among: example, game');

const fontCss = await notebookFonts();
const vault = name === 'game' ? await readVault() : undefined;
/** The cover of the real game says nothing: file managers show it as a thumbnail. */
const html = (player: Player) => vault
  ? notebookDocument(player, 'Carnet', vault.notebooks[player].join(''), fontCss + vault.notebookCss)
  : notebookHtml(EXAMPLE_GAME, player, fontCss);

await mkdir(folder, { recursive: true });
const browser = await chromium.launch();
try {
  for (const player of [1, 2] as const) {
    const page = await browser.newPage();
    await page.setContent(html(player));
    await page.evaluate(() => document.fonts.ready.then(() => undefined));
    const overflowing = await page.evaluate(() => [...document.querySelectorAll('section')]
      .flatMap((section, i) => section.scrollHeight > section.clientHeight ? [i + 1] : []));
    if (overflowing.length > 0) throw new Error(`Notebook ${player}: too much text on page(s) ${overflowing.join(', ')}`);
    const path = `${folder}/${name}-player-${player}.pdf`;
    await page.pdf({ path, width: `${PAGE.widthMm}mm`, height: `${PAGE.heightMm}mm`, printBackground: true });
    console.log(path);
  }
} finally {
  await browser.close();
}

// The site as it will be published: every file must be found under its path.
// Same rule as for the real game: only booleans or numbers in expect(), because a failure prints them.
import { readFile } from 'node:fs/promises';
import { expect, test, type Page } from '@playwright/test';
import { PIECES } from '../../src/audio/music.ts';

/** Counts everything that goes wrong on a page, from the start. */
function watch(page: Page) {
  const problems = { errors: 0, missing: 0 };
  page.on('pageerror', () => problems.errors++);
  page.on('response', (response) => {
    if (response.status() >= 400) problems.missing++;
  });
  page.on('requestfailed', (request) => {
    // The browser itself cancels a recording that it replaces or no longer needs.
    if (request.failure()?.errorText !== 'net::ERR_ABORTED') problems.missing++;
  });
  return problems;
}

/** Number of fonts that the page really loaded. A missing one would silently be replaced. */
const loadedFonts = (page: Page) =>
  page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter(({ status }) => status === 'loaded').length;
  });

/** Downloads a notebook as a player would. */
async function download(page: Page, name: string): Promise<Buffer> {
  const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('link', { name }).click()]);
  return readFile(await file.path());
}
const isPdf = (file: Buffer) => file.subarray(0, 5).toString() === '%PDF-' && file.length > 10_000;

test('the game starts, with its fonts and its music', async ({ page }) => {
  const problems = watch(page);
  await page.goto('./');
  await page.click('#start');
  await page.click('#close-notebooks');
  await page.waitForFunction(() => {
    const player = document.querySelector('audio');
    return player !== null && !player.paused && player.currentTime > 0;
  });
  expect(await page.locator('#stage canvas').count()).toBe(1);
  expect(await loadedFonts(page)).toBeGreaterThanOrEqual(2);
  expect(problems.errors).toBe(0);
  expect(problems.missing).toBe(0);
});

test('the prototype starts', async ({ page }) => {
  const problems = watch(page);
  await page.goto('prototype.html');
  await page.waitForSelector('#welcome:visible');
  await page.click('#welcome button');
  await page.waitForSelector('#hotspots button', { state: 'attached' });
  expect(await loadedFonts(page)).toBeGreaterThanOrEqual(2);
  expect(problems.errors).toBe(0);
  expect(problems.missing).toBe(0);
});

test('every recording is there', async ({ request }) => {
  // GitHub Pages says "audio/mp3" where Vite says "audio/mpeg".
  const answers = await Promise.all(PIECES.map(({ file }) => request.head(`audio/${file}`)));
  const found = answers.filter((answer) => answer.ok() && /^(audio|application)\/(ogg|mpeg|mp3)/.test(answer.headers()['content-type'] ?? ''));
  expect(found.length).toBe(PIECES.length);
});

test('the game gives two different notebooks, and the credits', async ({ page }) => {
  await page.goto('./');
  await page.click('#start');
  await page.waitForSelector('#notebooks:visible');
  expect(await page.locator('#notebooks svg').count()).toBe(1);
  const notebooks = [await download(page, 'Carnet du joueur 1'), await download(page, 'Carnet du joueur 2')] as const;
  expect(notebooks.every(isPdf)).toBe(true);
  expect(notebooks[0].equals(notebooks[1])).toBe(false);
  // Downloading must not leave the game.
  await page.keyboard.press('Escape');
  await page.click('#open-credits');
  expect(await page.locator('#credits li:visible').count()).toBe(PIECES.length);
  await page.keyboard.press('Escape');
  expect(await page.locator('#credits').isVisible()).toBe(false);
  expect(await page.locator('#start').isVisible()).toBe(true);
});

test.describe('on a phone', () => {
  test.use({ viewport: { width: 360, height: 640 } });

  test('the notebooks page gives the same files, and fits the screen', async ({ page }) => {
    const problems = watch(page);
    await page.goto('notebooks.html');
    const notebooks = [await download(page, 'Je suis le joueur 1'), await download(page, 'Je suis le joueur 2')] as const;
    expect(notebooks.every(isPdf)).toBe(true);
    expect(notebooks[0].equals(notebooks[1])).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(await loadedFonts(page)).toBeGreaterThanOrEqual(2);
    expect(problems.errors).toBe(0);
    expect(problems.missing).toBe(0);
  });
});

test('the licence of the 3D library comes with its code', async ({ request }) => {
  const text = await (await request.get('licenses.md')).text();
  expect(text.includes('three') && text.includes('MIT')).toBe(true);
});

test('a file that does not exist is an error, not the home page', async ({ request }) => {
  expect((await request.get('notebooks/missing.pdf')).status()).toBe(404);
});

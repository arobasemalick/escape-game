// Plays the real game in a browser, up to the last place that exists.
// Anti-spoiler: the clicks happen inside the page, and only booleans and numbers come out of it.
import { expect, test, type Page } from '@playwright/test';
import { HOLD_MS } from '../../src/game/hold.ts';

/** Clicks what solves a puzzle. Returns the number of clicks that could not be made. */
const solve = (page: Page, puzzle: number) =>
  page.evaluate(async (index) => {
    const path = '/vault/open/walkthrough.ts';
    const { WALKTHROUGH } = (await import(path)) as { WALKTHROUGH: { labels: string[] }[] };
    const pause = () => new Promise((resolve) => setTimeout(resolve, 20));
    let missing = 0;
    for (const label of WALKTHROUGH[index]?.labels ?? []) {
      const find = () => [...document.querySelectorAll<HTMLElement>('#hotspots [aria-label]')].find((zone) => zone.getAttribute('aria-label') === label);
      // The camera may still be moving.
      for (let i = 0; i < 200 && !find(); i++) await pause();
      const zone = find();
      if (zone) zone.click();
      else missing++;
      await pause();
    }
    return missing;
  }, puzzle);

const isTogether = (page: Page, puzzle: number) =>
  page.evaluate(async (index) => {
    const path = '/vault/open/walkthrough.ts';
    const { WALKTHROUGH } = (await import(path)) as { WALKTHROUGH: { together: boolean }[] };
    return WALKTHROUGH[index]?.together ?? false;
  }, puzzle);

const countPuzzles = (page: Page) =>
  page.evaluate(async () => {
    const path = '/vault/open/walkthrough.ts';
    const { WALKTHROUGH } = (await import(path)) as { WALKTHROUGH: unknown[] };
    return WALKTHROUGH.length;
  });

async function confirm(page: Page, together: boolean) {
  if (!together) {
    await page.click('#confirm');
    return;
  }
  await page.keyboard.down('s');
  await page.keyboard.down('l');
  await page.waitForTimeout(HOLD_MS + 500);
  await page.keyboard.up('s');
  await page.keyboard.up('l');
}

const puzzleNumber = (page: Page) => page.evaluate(() => Number(document.body.dataset.puzzle));
const failedAttempts = (page: Page) => page.evaluate(() => Number(document.body.dataset.failedAttempts));
const closeCard = (page: Page) => page.click('#card button', { timeout: 15_000 });

test('every puzzle of the real game can be solved by clicking, and survives a reload', async ({ page }) => {
  test.setTimeout(120_000);
  let errors = 0;
  page.on('pageerror', () => errors++);
  await page.goto('/game.html?story=secret');
  await page.click('#start');
  const count = await countPuzzles(page);
  expect(count).toBeGreaterThan(0);
  for (let puzzle = 0; puzzle < count; puzzle++) {
    // The card of a place, when the players enter it.
    if (await page.locator('#card').isVisible()) await closeCard(page);
    expect(await puzzleNumber(page)).toBe(puzzle + 1);
    expect(await solve(page, puzzle)).toBe(0);
    // The answer is still there after a reload.
    await page.reload();
    await page.click('#resume');
    await confirm(page, await isTogether(page, puzzle));
    await closeCard(page);
    expect(await puzzleNumber(page)).toBe(puzzle + 2);
    expect(await failedAttempts(page)).toBe(0);
  }
  expect(errors).toBe(0);
});

test('a wrong answer opens nothing', async ({ page }) => {
  await page.goto('/game.html?story=secret');
  await page.click('#start');
  await closeCard(page);
  // Nothing was touched.
  await page.click('#confirm');
  expect(await puzzleNumber(page)).toBe(1);
  expect(await page.locator('#card').isVisible()).toBe(false);
});

test('without the option in its address, the page shows the demonstration', async ({ page }) => {
  await page.goto('/game.html');
  await page.waitForSelector('#start');
  expect(await page.locator('.demo').count()).toBe(1);
  expect(await page.locator('canvas').count()).toBe(0);
});

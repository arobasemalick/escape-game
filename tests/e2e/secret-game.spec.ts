// Plays the real game in a browser, up to the last place that exists.
// Anti-spoiler: the clicks happen inside the page, and only booleans and numbers come out of it.
import { expect, test, type Page } from '@playwright/test';
import { HOLD_MS } from '../../src/game/hold.ts';
import type { GameStory } from '../../src/game/story.ts';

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

/** Number of clickable zones whose middle is hidden by a text or a button of the interface. */
const coveredZones = (page: Page) =>
  page.evaluate(() => {
    const covers = [...document.querySelectorAll('#objective, #answer button, #together, #tools button, #back')].map((element) => element.getBoundingClientRect());
    return [...document.querySelectorAll('#hotspots button')].map((zone) => zone.getBoundingClientRect()).filter((zone) => {
      const [x, y] = [zone.x + zone.width / 2, zone.y + zone.height / 2];
      return covers.some(({ left, right, top, bottom }) => x > left && x < right && y > top && y < bottom);
    }).length;
  });

const isTogether = (page: Page, puzzle: number) =>
  page.evaluate(async (index) => {
    const path = '/vault/open/walkthrough.ts';
    const { WALKTHROUGH } = (await import(path)) as { WALKTHROUGH: { together: boolean }[] };
    return WALKTHROUGH[index]?.together ?? false;
  }, puzzle);

/** Starts the game at the first puzzle of a place. Returns the puzzles of this place that can be played. */
const startAt = async (page: Page, place: number) => {
  await page.goto('/');
  await page.waitForSelector('#start');
  const puzzles = await page.evaluate(async (wanted) => {
    const [rules, texts, steps] = ['/src/game/campaign.ts', '/vault/open/texts.ts', '/vault/open/walkthrough.ts'];
    const { save, startCampaign } = (await import(rules)) as typeof import('../../src/game/campaign.ts');
    const { story } = (await import(texts)) as { story: GameStory };
    const { WALKTHROUGH } = (await import(steps)) as { WALKTHROUGH: unknown[] };
    const indexes = story.campaign.flatMap((puzzle, i) => (puzzle.place === wanted && i < WALKTHROUGH.length ? [i] : []));
    const first = indexes[0];
    if (first === undefined) return [];
    const values = story.campaign[first]?.slots.map(({ initial }) => initial) ?? [];
    localStorage.setItem(`escape-game:${story.id}`, save({ ...startCampaign(story.campaign), puzzle: first, values }));
    return indexes;
  }, place);
  await page.reload();
  return puzzles;
};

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

/** Position of the last puzzle: solving it ends the game. */
const LAST_PUZZLE = 6;
const isWon = (page: Page) => page.evaluate(() => document.body.dataset.won === 'true');
const puzzleNumber = (page: Page) => page.evaluate(() => Number(document.body.dataset.puzzle));
const failedAttempts = (page: Page) => page.evaluate(() => Number(document.body.dataset.failedAttempts));
const closeCard = (page: Page) => page.click('#card button', { timeout: 15_000 });

// One test per place, so that they run at the same time.
for (const place of [1, 2, 3]) {
  test(`place ${place}: every puzzle can be solved by clicking, and survives a reload`, async ({ page }) => {
    test.setTimeout(90_000);
    let errors = 0;
    page.on('pageerror', () => errors++);
    const puzzles = await startAt(page, place);
    expect(puzzles.length).toBeGreaterThan(0);
    await page.click('#resume');
    for (const puzzle of puzzles) {
      if (await page.locator('#card').isVisible()) await closeCard(page);
      expect(await puzzleNumber(page)).toBe(puzzle + 1);
      expect(await solve(page, puzzle)).toBe(0);
      expect(await coveredZones(page)).toBe(0);
      // The answer is still there after a reload.
      await page.reload();
      await page.click('#resume');
      await confirm(page, await isTogether(page, puzzle));
      await closeCard(page);
      if (puzzle < LAST_PUZZLE) expect(await puzzleNumber(page)).toBe(puzzle + 2);
      expect(await isWon(page)).toBe(puzzle === LAST_PUZZLE);
      expect(await failedAttempts(page)).toBe(0);
    }
    expect(errors).toBe(0);
  });
}

test('a wrong answer opens nothing', async ({ page }) => {
  await page.goto('/');
  await page.click('#start');
  await page.click('#close-notebooks');
  await closeCard(page);
  // Nothing was touched.
  await page.click('#confirm');
  expect(await puzzleNumber(page)).toBe(1);
  expect(await page.locator('#card').isVisible()).toBe(false);
});

test('the notebooks have their own screen, after the introduction or when resuming', async ({ page }) => {
  const visible = (selector: string) => page.locator(selector).isVisible();
  await page.goto('/');
  // A new game: introduction, notebooks, then the first place.
  await page.waitForSelector('#start:visible');
  expect(await visible('#open-notebooks')).toBe(false);
  await page.click('#start');
  expect(await visible('#notebooks')).toBe(true);
  expect(await visible('#welcome')).toBe(false);
  // Changing one's mind goes back to the introduction.
  await page.keyboard.press('Escape');
  expect(await visible('#welcome')).toBe(true);
  await page.click('#start');
  await page.click('#close-notebooks');
  expect(await visible('#notebooks')).toBe(false);
  await closeCard(page);
  await page.click('#confirm');
  // Resuming goes straight to the game, but the notebooks can still be found.
  await page.reload();
  await page.click('#open-notebooks');
  expect(await visible('#notebooks')).toBe(true);
  await page.click('#close-notebooks');
  expect(await visible('#resume')).toBe(true);
  await page.click('#resume');
  expect(await visible('#notebooks')).toBe(false);
  expect(await visible('#objective')).toBe(true);
});

test('the demonstration has its own address, and none of the real game', async ({ page }) => {
  await page.goto('/?story=demo');
  await page.waitForSelector('#start');
  expect(await page.locator('.demo').count()).toBe(1);
  expect(await page.locator('canvas').count()).toBe(0);
});

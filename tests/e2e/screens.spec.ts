// The screens every place shares, with the demonstration story.
// Same rule as for the real game: only booleans or numbers in expect(), because a failure prints them.
import { expect, test, type Page } from '@playwright/test';
import { DEMO_STORY } from '../../src/game/demo.ts';
import { HOLD_MS } from '../../src/game/hold.ts';

const visible = (page: Page, selector: string) => page.locator(selector).isVisible();
const shows = async (page: Page, selector: string, text: string) => ((await page.textContent(selector)) ?? '').includes(text);
const puzzleNumber = (page: Page) => page.evaluate(() => Number(document.body.dataset.puzzle));

/** Clicks each slot until it shows the wanted value, as a player would. */
async function choose(page: Page, values: readonly string[]) {
  for (const [slot, value] of values.entries()) {
    const button = page.locator('.demo-slot').nth(slot);
    for (let i = 0; i < 10 && (await button.getAttribute('data-value')) !== value; i++) await button.click();
  }
}
async function begin(page: Page) {
  await page.goto('/?story=demo');
  await page.click('#start');
  await page.click('#card button');
}
async function holdBoth(page: Page, ms: number) {
  await page.keyboard.down('s');
  await page.keyboard.down('l');
  await page.waitForTimeout(ms);
  await page.keyboard.up('s');
  await page.keyboard.up('l');
}
const solution = (puzzle: number) => DEMO_STORY.campaign[puzzle]?.solution ?? [];

test('a whole game: places, mouse changes, puzzles, ending, then a new game', async ({ page }) => {
  let errors = 0;
  page.on('pageerror', () => errors++);
  await page.goto('/?story=demo');
  expect(await visible(page, '#resume')).toBe(false);
  await page.click('#start');
  const music = new Set<string>();
  for (const [index, { place, together }] of DEMO_STORY.campaign.entries()) {
    expect(await shows(page, '#card', DEMO_STORY.places[place].title)).toBe(true);
    // The mouse goes to player 1, then 2, then 1.
    expect(await shows(page, '#card', `Joueur ${place === 2 ? 2 : 1}`)).toBe(true);
    // Another place, another piece of music.
    await page.waitForFunction((heard) => {
      const player = document.querySelector('audio');
      return player && !player.paused && player.currentTime > 0 && !heard.includes(player.src);
    }, [...music]);
    music.add(await page.evaluate(() => document.querySelector('audio')?.src ?? ''));
    // The next objective waits until the players have read the card.
    expect(await visible(page, '#objective')).toBe(false);
    await page.click('#card button');
    expect(await visible(page, '#objective')).toBe(true);
    await choose(page, solution(index));
    if (together) await holdBoth(page, HOLD_MS + 500);
    else await page.click('#confirm');
    expect(await shows(page, '#card', DEMO_STORY.puzzles[index]?.success.title ?? '?')).toBe(true);
    await page.click('#card button');
  }
  expect(await shows(page, '#card', DEMO_STORY.ending.title)).toBe(true);
  expect(await page.evaluate(() => document.body.dataset.won === 'true')).toBe(true);
  await page.click('#card button');
  await page.waitForSelector('#start:visible');
  expect(await visible(page, '#resume')).toBe(false);
  expect(errors).toBe(0);
});

test('a wrong or incomplete answer is explained, and does not block the game', async ({ page }) => {
  await begin(page);
  const status = () => page.textContent('#answer [role=status]');
  await page.click('#confirm');
  const incomplete = await status();
  await choose(page, ['vert', 'trois']);
  await page.click('#confirm');
  const wrong = await status();
  expect(!!incomplete && !!wrong && incomplete !== wrong).toBe(true);
  // The message goes away as soon as the players change something.
  await choose(page, ['bleu']);
  expect((await status()) === wrong).toBe(false);
  await page.click('#confirm');
  expect(await visible(page, '#card')).toBe(true);
});

test('hints come one at a time, only when asked', async ({ page }) => {
  await begin(page);
  const hints = page.locator('#hints li');
  await page.click('#open-hints');
  expect(await hints.count()).toBe(0);
  for (const count of [1, 2, 3]) {
    await page.click('#next-hint');
    expect(await hints.count()).toBe(count);
  }
  expect(await visible(page, '#next-hint')).toBe(false);
  await page.keyboard.press('Escape');
  expect(await visible(page, '#hints')).toBe(false);
  await page.click('#open-hints');
  expect(await hints.count()).toBe(3);
});

/** The demonstration's second puzzle is confirmed with both keys. */
async function goToSecondPuzzle(page: Page) {
  await begin(page);
  await choose(page, solution(0));
  await page.click('#confirm');
  await page.click('#card button');
  await page.click('#card button');
  expect(await puzzleNumber(page)).toBe(2);
}

test('confirming together also explains a wrong or incomplete answer', async ({ page }) => {
  await goToSecondPuzzle(page);
  const status = () => page.textContent('#together [role=status]');
  const ready = await status();
  await holdBoth(page, HOLD_MS + 500);
  const incomplete = await status();
  await choose(page, ['nord']);
  expect((await status()) === ready).toBe(true);
  await holdBoth(page, HOLD_MS + 500);
  const wrong = await status();
  expect(new Set([ready, incomplete, wrong]).size).toBe(3);
});

test('keys do nothing while a panel is open', async ({ page }) => {
  await goToSecondPuzzle(page);
  await choose(page, solution(1));
  await page.click('#open-hints');
  await holdBoth(page, HOLD_MS + 500);
  expect(await visible(page, '#card')).toBe(false);
  await page.click('#close-hints');
  await holdBoth(page, HOLD_MS + 500);
  expect(await visible(page, '#card')).toBe(true);
});

test('the game resumes where it was after a reload', async ({ page }) => {
  await begin(page);
  await choose(page, solution(0));
  await page.click('#confirm');
  // Reloaded while the story is on screen: it must be shown again.
  await page.reload();
  await page.click('#resume');
  expect(await shows(page, '#card', DEMO_STORY.puzzles[0]?.success.title ?? '?')).toBe(true);
  await page.click('#card button');
  await page.click('#card button');
  await choose(page, ['nord']);
  await page.click('#open-hints');
  await page.click('#next-hint');
  await page.reload();
  expect(await visible(page, '#resume')).toBe(true);
  await page.click('#resume');
  expect(await puzzleNumber(page)).toBe(2);
  expect((await page.locator('.demo-slot').first().getAttribute('data-value')) === 'nord').toBe(true);
  await page.click('#open-hints');
  expect(await page.locator('#hints li').count()).toBe(1);
});

test('a new game erases the previous one, after a confirmation', async ({ page }) => {
  await begin(page);
  await choose(page, solution(0));
  await page.click('#confirm');
  await page.click('#card button');
  await page.reload();
  await page.click('#start');
  // The first click only asks.
  expect(await visible(page, '#welcome')).toBe(true);
  await page.click('#start');
  expect(await puzzleNumber(page)).toBe(1);
});

test('a damaged save starts a new game', async ({ page }) => {
  let errors = 0;
  page.on('pageerror', () => errors++);
  await page.goto('/?story=demo');
  await page.evaluate((id) => localStorage.setItem(`escape-game:${id}`, '{"version":1,"puzzle":12}'), DEMO_STORY.id);
  await page.reload();
  expect(await visible(page, '#start')).toBe(true);
  expect(await visible(page, '#resume')).toBe(false);
  expect(errors).toBe(0);
});

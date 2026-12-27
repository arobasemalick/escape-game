// Plays the game with real clicks and real keys.
// Anti-spoiler: no picture, and only booleans or numbers in expect(), because a failure prints them.
import { expect, test, type Page } from '@playwright/test';
import { SYMBOLS, type GameContent } from '../../src/game/content.ts';
import { EXAMPLE_GAME } from '../../src/game/example.ts';
import { HOLD_MS, solutionOf } from '../../src/game/rules.ts';
import { OTHER_GAME } from '../fixtures/other-game.ts';

/** Longer than the hold, with a margin for slow computers. */
const LONG_ENOUGH = HOLD_MS + 1000;

/** Makes the page play another content, by replacing the file that chooses it. */
async function useContent(page: Page, content: GameContent) {
  await page.route('**/src/game/selected.ts*', (route) =>
    route.fulfill({ contentType: 'text/javascript', body: `export const GAME = ${JSON.stringify(content)};` }),
  );
}

async function enter(page: Page) {
  await page.goto('/prototype.html');
  await page.click('#start');
}

async function goToCabinet(page: Page) {
  await page.click('.hotspot >> nth=1');
  await page.waitForSelector('#hold:visible');
}

/** Each dial has two zones: back (even), forward (odd). Every dial starts on the last symbol. */
async function turn(page: Page, dial: number, notches: number) {
  for (let i = 0; i < notches; i++) await page.click(`.hotspot >> nth=${dial * 2 + 1}`);
}
async function solve(page: Page, content: GameContent) {
  for (const [dial, symbol] of solutionOf(content).entries()) {
    await turn(page, dial, (SYMBOLS.indexOf(symbol) + 1) % SYMBOLS.length);
  }
}

async function holdBoth(page: Page) {
  await page.keyboard.down('s');
  await page.keyboard.down('l');
}
async function releaseBoth(page: Page) {
  await page.keyboard.up('s');
  await page.keyboard.up('l');
}

const isOpen = (page: Page) => page.evaluate(() => document.body.dataset.cabinet === 'open');
const heldKeys = (page: Page) => page.locator('.key[data-held]').count();

test('the example game can be won from start to finish, then played again', async ({ page }) => {
  let errors = 0;
  page.on('pageerror', () => errors++);
  await enter(page);
  await page.click('.hotspot >> nth=0');
  await page.waitForSelector('#back:visible');
  expect(await page.locator('.hotspot').count()).toBe(EXAMPLE_GAME.decanters.length);
  await page.click('#back');
  await goToCabinet(page);
  await solve(page, EXAMPLE_GAME);
  expect(await isOpen(page)).toBe(false);
  await holdBoth(page);
  await page.waitForSelector('#ending:visible');
  expect(await isOpen(page)).toBe(true);
  expect(errors).toBe(0);
  await releaseBoth(page);
  await page.click('#replay');
  await page.waitForSelector('#welcome:visible');
  expect(await isOpen(page)).toBe(false);
});

test('the objective stays on screen in every view until the win', async ({ page }) => {
  const objective = page.locator('#objective');
  await page.goto('/prototype.html');
  expect(await objective.isVisible()).toBe(false);
  await page.click('#start');
  expect(await objective.isVisible()).toBe(true);
  await page.click('.hotspot >> nth=0');
  // During the camera move too.
  expect(await objective.isVisible()).toBe(true);
  await page.waitForSelector('#back:visible');
  expect(await objective.isVisible()).toBe(true);
  await page.click('#back');
  await goToCabinet(page);
  expect(await objective.isVisible()).toBe(true);
  await solve(page, EXAMPLE_GAME);
  await holdBoth(page);
  await page.waitForSelector('#ending:visible');
  expect(await objective.isVisible()).toBe(false);
});

test('winning opens the cabinet with any other content', async ({ page }) => {
  const sameSolution = solutionOf(OTHER_GAME).every((symbol, i) => symbol === solutionOf(EXAMPLE_GAME)[i]);
  expect(sameSolution).toBe(false);
  await useContent(page, OTHER_GAME);
  await enter(page);
  await goToCabinet(page);
  // The solution of the example must not work here.
  await solve(page, EXAMPLE_GAME);
  await holdBoth(page);
  await page.waitForTimeout(LONG_ENOUGH);
  expect(await isOpen(page)).toBe(false);
  await releaseBoth(page);
  // Back to the starting symbols, then the right ones.
  for (const [dial, symbol] of solutionOf(EXAMPLE_GAME).entries()) {
    await turn(page, dial, SYMBOLS.length - 1 - SYMBOLS.indexOf(symbol));
  }
  await solve(page, OTHER_GAME);
  await holdBoth(page);
  await page.waitForSelector('#ending:visible');
  expect(await isOpen(page)).toBe(true);
});

test('the screenshot shortcut opens the cabinet of the example only', async ({ page }) => {
  await page.goto('/prototype.html?still&open');
  await page.waitForSelector('body[data-ready]');
  expect(await isOpen(page)).toBe(true);
  await useContent(page, OTHER_GAME);
  await page.goto('/prototype.html?still&open');
  await page.waitForSelector('body[data-ready]');
  expect(await isOpen(page)).toBe(false);
});

test('a wrong combination is refused, and does not prevent winning afterwards', async ({ page }) => {
  await enter(page);
  await goToCabinet(page);
  await solve(page, EXAMPLE_GAME);
  await turn(page, 0, 1);
  await holdBoth(page);
  await page.waitForTimeout(LONG_ENOUGH);
  expect(await isOpen(page)).toBe(false);
  await turn(page, 0, SYMBOLS.length - 1);
  // The dials are right again, but the keys have not been released since the refusal.
  await page.waitForTimeout(LONG_ENOUGH);
  expect(await isOpen(page)).toBe(false);
  await releaseBoth(page);
  await holdBoth(page);
  await page.waitForSelector('#ending:visible');
  expect(await isOpen(page)).toBe(true);
});

test('one key alone, or keys held elsewhere, do nothing', async ({ page }) => {
  await enter(page);
  await holdBoth(page);
  expect(await heldKeys(page)).toBe(0);
  await releaseBoth(page);
  await goToCabinet(page);
  await solve(page, EXAMPLE_GAME);
  await page.keyboard.down('s');
  expect(await heldKeys(page)).toBe(1);
  await page.waitForTimeout(LONG_ENOUGH);
  expect(await isOpen(page)).toBe(false);
  // Leaving the cabinet releases the key.
  await page.keyboard.press('Escape');
  await page.waitForSelector('button.hotspot');
  await goToCabinet(page);
  expect(await heldKeys(page)).toBe(0);
});

test('hovering half a dial shows both of its arrows, and no other', async ({ page }) => {
  await enter(page);
  await goToCabinet(page);
  const visibleArrows = () => page.locator('.hotspot').evaluateAll((zones) =>
    zones.flatMap((zone, i) => (Number(getComputedStyle(zone, '::after').opacity) > 0.4 ? [i] : [])).join());
  // Zones 4 and 5 are the two halves of the third dial.
  for (const half of [4, 5]) {
    await page.hover(`.hotspot >> nth=${half}`);
    await page.waitForTimeout(300);
    expect((await visibleArrows()) === '4,5').toBe(true);
  }
});

test('losing the focus releases both keys', async ({ page }) => {
  await enter(page);
  await goToCabinet(page);
  await solve(page, EXAMPLE_GAME);
  await holdBoth(page);
  expect(await heldKeys(page)).toBe(2);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  expect(await heldKeys(page)).toBe(0);
  await page.waitForTimeout(LONG_ENOUGH);
  expect(await isOpen(page)).toBe(false);
});

test('the music starts with the game, and the sound can be turned off', async ({ page }) => {
  let warnings = 0;
  page.on('console', (message) => {
    if (message.text().includes('Music could not start')) warnings++;
  });
  await page.goto('/prototype.html');
  expect(await page.locator('audio').count()).toBe(0);
  await page.click('#start');
  await page.waitForFunction(() => (document.querySelector('audio')?.currentTime ?? 0) > 0.2);
  expect(warnings).toBe(0);
  const label = () => page.textContent('#sound');
  const before = await label();
  await page.click('#sound');
  expect((await label()) === before).toBe(false);
  await page.click('#sound');
  expect((await label()) === before).toBe(true);
});

// The blind testers' referee, played with scripted testers: no Codex, no allowance used.
import { expect, test, type Page } from '@playwright/test';
import { SCREEN } from '../../scripts/playtest/prompts.ts';
import { playGame, type Seat } from '../../scripts/playtest/referee.ts';
import { SYMBOLS } from '../../src/game/content.ts';
import { DEMO_STORY } from '../../src/game/demo.ts';
import { EXAMPLE_GAME } from '../../src/game/example.ts';
import { solutionOf } from '../../src/game/rules.ts';

test.use({ viewport: SCREEN });

interface Heard { readonly prompt: string; readonly images: number }

/** Answers with the given turns in order, then repeats the last one. */
function scripted(turns: readonly ((heard: string) => object | Promise<object>)[], heard: Heard[]): Seat {
  let next = 0;
  return {
    notebooks: [Buffer.from('page')],
    situation: 'situation',
    tester: {
      ask(prompt, images) {
        heard.push({ prompt, images: images.length });
        if (prompt.startsWith('La partie est terminée')) return Promise.resolve({ puzzle: [], interface: [], look: [], agent: [] });
        const turn = turns[Math.min(next++, turns.length - 1)];
        return Promise.resolve(turn?.(prompt));
      },
    },
  };
}

async function center(page: Page, zone: number) {
  const box = await page.locator('.hotspot').nth(zone).boundingBox();
  if (!box) throw new Error('No such zone');
  return { x: Math.round(box.x + box.width / 2), y: Math.round(box.y + box.height / 2) };
}
const hold = { type: 'hold', x: 0, y: 0, times: 1 };
const click = async (page: Page, zone: number, times = 1) => ({ type: 'click', ...(await center(page, zone)), times });
const start = async (page: Page) => {
  const box = await page.locator('#start').boundingBox();
  return { message: '', actions: [{ type: 'click', x: (box?.x ?? 0) + 5, y: (box?.y ?? 0) + 5, times: 1 }] };
};

test('two testers win by talking, and only see pictures', async ({ page }) => {
  await page.goto('/prototype.html');
  const [pilotHeard, partnerHeard]: [Heard[], Heard[]] = [[], []];
  const pilot = scripted([
    () => start(page),
    async () => ({ message: 'question', actions: [await click(page, 1)] }),
    async () => {
      const notches = solutionOf(EXAMPLE_GAME).map((symbol) => (SYMBOLS.indexOf(symbol) + 1) % SYMBOLS.length);
      const turns = notches.map((times, dial) => click(page, dial * 2 + 1, times));
      return { message: '', actions: [...(await Promise.all(turns)), hold] };
    },
  ], pilotHeard);
  const partner = scripted([() => ({ message: 'réponse' })], partnerHeard);
  const outcome = await playGame(page, [pilot, partner], { attempts: 10, turns: 10 });
  expect(outcome.won).toBe(true);
  expect(outcome.turns).toBe(3);
  expect(outcome.failedAttempts).toBe(0);
  expect(outcome.missedClicks).toBe(0);
  expect(outcome.debriefs.length).toBe(2);
  // Notebook and screen first, then the screen alone, then no picture for the debrief.
  expect(pilotHeard.map(({ images }) => images).join()).toBe('2,1,1,0');
  expect(partnerHeard.some(({ prompt }) => prompt.includes('question'))).toBe(true);
  expect(pilotHeard.some(({ prompt }) => prompt.includes('réponse'))).toBe(true);
});

test('in a longer game, testers stop after the last puzzle they were given', async ({ page }) => {
  await page.goto('/?story=demo');
  await page.waitForSelector('#start:visible');
  const clickOn = async (selector: string, times = 1) => {
    const box = await page.locator(selector).boundingBox();
    return { type: 'click', x: Math.round((box?.x ?? 0) + (box?.width ?? 0) / 2), y: Math.round((box?.y ?? 0) + (box?.height ?? 0) / 2), times };
  };
  const { slots, solution } = DEMO_STORY.campaign[0] ?? { slots: [], solution: [] };
  const pilot = scripted([
    async () => ({ message: '', actions: [await clickOn('#start')] }),
    async () => ({ message: '', actions: [await clickOn('#card button')] }),
    async () => {
      const clicks = await Promise.all(slots.map(({ options, initial }, i) =>
        clickOn(`.demo-slot >> nth=${i}`, (options.indexOf(solution[i] ?? '') - options.indexOf(initial ?? '') + options.length) % options.length || options.length)));
      const confirm = await clickOn('#confirm');
      // The second click must be dropped: it was not meant for the card that appears.
      return { message: '', actions: [...clicks, confirm, confirm] };
    },
    async () => ({ message: '', actions: [await clickOn('#card button')] }),
  ], []);
  const outcome = await playGame(page, [pilot], { attempts: 3, turns: 8, lastPuzzle: 1 });
  expect(outcome.won).toBe(true);
  expect(outcome.turns).toBe(4);
  expect(outcome.missedClicks).toBe(0);
  expect(outcome.transcript.every(({ puzzle }) => puzzle === 1)).toBe(true);
});

test('the game stops after too many refused combinations, or too many turns', async ({ page }) => {
  await page.goto('/prototype.html');
  const pilot = scripted([
    () => start(page),
    async () => ({ message: '', actions: [await click(page, 1)] }),
    () => ({ message: '', actions: [hold, hold, hold] }),
  ], []);
  const refused = await playGame(page, [pilot], { attempts: 2, turns: 10 });
  expect(refused.end === 'too many attempts').toBe(true);
  expect(refused.failedAttempts).toBe(2);
  await page.reload();
  const idle = await playGame(page, [scripted([() => ({ message: '', actions: [{ type: 'click', x: 0, y: 0, times: 2 }] })], [])], { attempts: 2, turns: 3 });
  expect(idle.end === 'too many turns').toBe(true);
  expect(idle.turns).toBe(3);
  expect(idle.missedClicks).toBe(6);
});

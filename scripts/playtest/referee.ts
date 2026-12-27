// The referee stands between the testers and the game. It is the only one with a browser:
// testers receive pictures and messages, and answer with a message and mouse actions.
// It knows neither the puzzle nor what the testers are, so it can be reused for any game.
import type { Page } from '@playwright/test';
import { DEBRIEF_SCHEMA, PARTNER_SCHEMA, PILOT_SCHEMA, PROMPTS } from './prompts.ts';

export interface Tester {
  /** Sends a text and pictures (PNG), and returns an answer that follows the JSON schema. */
  ask(prompt: string, images: readonly Buffer[], schema: object): Promise<unknown>;
}

export interface Seat {
  readonly tester: Tester;
  /** Pictures of the notebook pages this tester owns. */
  readonly notebooks: readonly Buffer[];
  /** What this tester must know about its situation. */
  readonly situation: string;
}

interface Action {
  readonly type: 'click' | 'hover' | 'hold';
  readonly x: number;
  readonly y: number;
  readonly times: number;
}
interface PilotAnswer {
  readonly message: string;
  readonly actions: readonly Action[];
}
interface Debrief {
  readonly puzzle: readonly string[];
  readonly interface: readonly string[];
  readonly agent: readonly string[];
}

export interface Outcome {
  readonly won: boolean;
  readonly end: 'won' | 'too many attempts' | 'too many turns';
  readonly turns: number;
  readonly failedAttempts: number;
  /** Clicks that hit no button nor clickable zone. */
  readonly missedClicks: number;
  readonly minutes: number;
  readonly debriefs: readonly Debrief[];
  readonly transcript: readonly object[];
}

export interface Limits {
  readonly attempts: number;
  readonly turns: number;
}

/** Longer than the hold asked by the game (HOLD_MS). */
const HOLD_FOR = 3000;
/** Enough for a camera move to end. */
const SETTLE_FOR = 1700;

/** The page reports its progress on <body>, whatever the puzzle is. */
const progress = (page: Page) =>
  page.evaluate(() => ({
    won: document.body.dataset.won === 'true',
    failedAttempts: Number(document.body.dataset.failedAttempts),
  }));

/** Returns the number of clicks that hit nothing. */
async function act(page: Page, { type, x, y, times }: Action): Promise<number> {
  let missed = 0;
  if (type === 'hold') {
    await page.keyboard.down('s');
    await page.keyboard.down('l');
    await page.waitForTimeout(HOLD_FOR);
    await page.keyboard.up('s');
    await page.keyboard.up('l');
    return missed;
  }
  await page.mouse.move(x, y);
  if (type === 'click') {
    for (let i = 0; i < times; i++) {
      if (!(await page.evaluate(([x, y]) => !!document.elementFromPoint(x, y)?.closest('button'), [x, y] as const))) missed++;
      await page.mouse.click(x, y);
      await page.waitForTimeout(100);
    }
  }
  await page.waitForTimeout(SETTLE_FOR);
  return missed;
}

/** The first seat controls the mouse. The others only talk. The page must already show the game. */
export async function playGame(page: Page, seats: readonly Seat[], limits: Limits): Promise<Outcome> {
  const [pilot, ...partners] = seats;
  if (!pilot) throw new Error('A game needs at least one tester');
  const startedAt = Date.now();
  const transcript: object[] = [];
  const introduced = new Set<Seat>();

  /** The first question to a tester also carries the rules and its notebook. */
  async function ask(seat: Seat, text: string, schema: object) {
    const images = [await page.screenshot()];
    if (!introduced.has(seat)) {
      introduced.add(seat);
      images.unshift(...seat.notebooks);
      text = [PROMPTS.rules(seat === pilot, limits), seat.situation, PROMPTS.pictures(seat.notebooks.length), text].join('\n\n');
    }
    return seat.tester.ask(text, images, schema);
  }

  let { won, failedAttempts } = await progress(page);
  let turns = 0;
  let missedClicks = 0;
  let heard = '';
  while (!won && failedAttempts < limits.attempts && turns < limits.turns) {
    turns++;
    const remaining = limits.attempts - failedAttempts;
    const { message, actions } = (await ask(pilot, PROMPTS.turn(turns, remaining, heard), PILOT_SCHEMA)) as PilotAnswer;
    for (const action of actions) {
      missedClicks += await act(page, action);
      ({ won, failedAttempts } = await progress(page));
      if (won || failedAttempts >= limits.attempts) break;
    }
    const replies: string[] = [];
    if (!won) {
      for (const partner of partners) {
        const reply = (await ask(partner, PROMPTS.turn(turns, limits.attempts - failedAttempts, message), PARTNER_SCHEMA)) as { message: string };
        replies.push(reply.message);
      }
    }
    heard = replies.join('\n');
    transcript.push({ turn: turns, pilot: message, actions, partners: replies, won, failedAttempts, missedClicks });
  }

  const minutes = (Date.now() - startedAt) / 60_000;
  const debriefs: Debrief[] = [];
  for (const seat of seats) {
    if (introduced.has(seat)) debriefs.push((await seat.tester.ask(PROMPTS.debrief(won), [], DEBRIEF_SCHEMA)) as Debrief);
  }
  const end = won ? 'won' : failedAttempts >= limits.attempts ? 'too many attempts' : 'too many turns';
  return { won, end, turns, failedAttempts, missedClicks, minutes, debriefs, transcript };
}

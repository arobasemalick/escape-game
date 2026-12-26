import { describe, expect, test } from 'vitest';
import { notebookHtml } from '../scripts/notebook-html.ts';
import { EXAMPLE_GAME } from '../src/game/example.ts';
import { GUEST_LABELS, LIQUEUR_LABELS, STOPPER_LABELS, SYMBOL_LABELS } from '../src/text/labels.ts';

/** Text a player can read: no styles, no tags. */
const readable = (html: string) =>
  html.replace(/<style>[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ').toLowerCase();

const pages = (html: string) => html.split('<section').slice(1).map((page) => readable(`<section${page}`));
const found = (text: string, labels: Record<string, string>) =>
  Object.values(labels).filter((label) => text.includes(label.toLowerCase()));

const butler = notebookHtml(EXAMPLE_GAME, 1);
const glassmaker = notebookHtml(EXAMPLE_GAME, 2);

describe('notebooks', () => {
  test('the butler knows every guest and the served liqueurs, but no stopper or symbol', () => {
    const text = readable(butler);
    expect(found(text, GUEST_LABELS)).toHaveLength(EXAMPLE_GAME.service.length);
    expect(found(text, LIQUEUR_LABELS)).toHaveLength(new Set(EXAMPLE_GAME.service.map((s) => s.liqueur)).size);
    expect(found(text, STOPPER_LABELS)).toEqual([]);
    expect(found(text, SYMBOL_LABELS)).toEqual([]);
    expect(butler).not.toContain('<svg data-icon');
  });

  test('the glassmaker knows every stopper and symbol, but no guest or liqueur', () => {
    const text = readable(glassmaker);
    expect(found(text, STOPPER_LABELS)).toHaveLength(Object.keys(STOPPER_LABELS).length);
    expect(found(text, SYMBOL_LABELS)).toHaveLength(Object.keys(SYMBOL_LABELS).length);
    expect(found(text, GUEST_LABELS)).toEqual([]);
    expect(found(text, LIQUEUR_LABELS)).toEqual([]);
  });

  test.each([['butler', butler], ['glassmaker', glassmaker]])(
    'the cover of the %s notebook reveals nothing, since file managers show it as a thumbnail',
    (_name, html) => {
      const cover = pages(html)[0] ?? '';
      for (const labels of [GUEST_LABELS, LIQUEUR_LABELS, STOPPER_LABELS, SYMBOL_LABELS]) {
        expect(found(cover, labels)).toEqual([]);
      }
    },
  );

  test('the serving order and the tastes are on separate pages, listed in different orders', () => {
    const [order, tastes] = pages(butler).filter((page) => found(page, GUEST_LABELS).length > 0);
    const positions = (page = '') =>
      Object.values(GUEST_LABELS).sort((a, b) => page.indexOf(a.toLowerCase()) - page.indexOf(b.toLowerCase()));
    expect(found(order ?? '', LIQUEUR_LABELS)).toEqual([]);
    expect(positions(tastes)).not.toEqual(positions(order));
  });
});

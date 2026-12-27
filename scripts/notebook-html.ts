// Builds the HTML of a player's notebook. notebooks.ts then prints it to PDF.
// One <section> per page, sized like a phone screen so that nobody has to zoom.
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { STOPPER_PATHS, SYMBOL_PATHS } from '../src/art/icons.ts';
import { STOPPERS, type GameContent, type Guest, type Stopper } from '../src/game/content.ts';
import type { Player } from '../src/game/rules.ts';
import { GUEST_LABELS, LIQUEUR_LABELS, STOPPER_LABELS, SYMBOL_LABELS } from '../src/text/labels.ts';

const require = createRequire(import.meta.url);

/** Embeds a font in the page, so that the PDF does not depend on fonts installed on this computer. */
async function fontFace(family: string, weight: number, file: string): Promise<string> {
  const data = await readFile(require.resolve(file), 'base64');
  return `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url(data:font/woff2;base64,${data}) format('woff2'); }`;
}

export const notebookFonts = async () =>
  (await Promise.all([
    fontFace('Limelight', 400, '@fontsource/limelight/files/limelight-latin-400-normal.woff2'),
    fontFace('Josefin Sans', 400, '@fontsource/josefin-sans/files/josefin-sans-latin-400-normal.woff2'),
    fontFace('Josefin Sans', 600, '@fontsource/josefin-sans/files/josefin-sans-latin-600-normal.woff2'),
  ])).join('\n');

export const PAGE = { widthMm: 90, heightMm: 180 } as const;

const NOTEBOOK_TITLES: Record<Player, string> = { 1: 'Carnet du majordome', 2: 'Carnet du verrier' };

/** Each remark fits any liqueur, so it never hints at the answer. */
const TASTES: Record<Guest, (liqueur: string) => string> = {
  doctor: (liqueur) => `se prescrit la liqueur ${liqueur}. Sans ordonnance.`,
  notary: (liqueur) => `s’en tient à la liqueur ${liqueur}. Il en garde les reçus.`,
  countess: (liqueur) => `ne boit que la liqueur ${liqueur}. Pour ses nerfs, dit-elle.`,
  iris: (liqueur) => `prend la liqueur ${liqueur}, et ne s’en justifie jamais.`,
  colonel: (liqueur) => `réclame la liqueur ${liqueur}. Bruyamment.`,
};

/** Fixed order, unrelated to the serving order. */
const TASTES_ORDER: readonly Guest[] = ['doctor', 'notary', 'countess', 'iris', 'colonel'];

const icon = (path: string) =>
  `<svg data-icon viewBox="0 0 100 100" aria-hidden="true"><path fill-rule="evenodd" d="${path}"/></svg>`;

/** Half sun drawn as an SVG, which prints more reliably than a CSS gradient. */
const sunburst = `<svg class="sunburst" viewBox="-100 -100 200 100">${Array.from({ length: 13 }, (_, i) => {
  const angle = ((i - 6) * Math.PI) / 13;
  const [near, far, half] = [22, 98, 0.045];
  const point = (a: number, r: number) => `${(Math.sin(a) * r).toFixed(1)} ${(-Math.cos(a) * r).toFixed(1)}`;
  return `<path d="M${point(angle - half, near)}L${point(angle - half, far)}L${point(angle + half, far)}L${point(angle + half, near)}Z"/>`;
}).join('')}<path d="M-16 0a16 16 0 0 1 32 0Z"/></svg>`;

const cover = (player: Player, title: string) => `
  <section class="cover">
    ${sunburst}
    <p class="player">Joueur ${player}</p>
    <h1>${title}</h1>
    <p class="warning">Pour vos yeux seulement</p>
  </section>`;

const instructions = `
  <section>
    <h2>Avant de commencer</h2>
    <p>Ce carnet est à vous seul. <strong>Ne le montrez pas</strong> : décrivez-le à voix haute.</p>
    <p>Votre partenaire en possède un autre, qui dit autre chose.</p>
    <p>L’écran, lui, montre ce que les carnets ne disent pas.</p>
    <p class="aside">Aucun chronomètre. La maison a tout son temps.</p>
  </section>`;

function butlerPages(content: GameContent): string {
  const liqueurOf = new Map(content.service.map(({ guest, liqueur }) => [guest, liqueur]));
  const order = content.service.map(({ guest }) => `<li>${GUEST_LABELS[guest]}</li>`).join('');
  const tastes = TASTES_ORDER.map((guest) => {
    const liqueur = liqueurOf.get(guest);
    if (!liqueur) throw new Error('Invalid game content: a guest is not served');
    return `<p class="taste"><strong>${GUEST_LABELS[guest]}</strong> ${TASTES[guest](`<em>${LIQUEUR_LABELS[liqueur]}</em>`)}</p>`;
  }).join('');
  return `
  <section>
    <h2>L’ordre du service</h2>
    <p>Monsieur ne plaisante pas avec le protocole. On sert toujours dans cet ordre :</p>
    <ol>${order}</ol>
    <p>Sur son cabinet à liqueurs, Monsieur a voulu un cadran par invité. Il sert de gauche à droite, et n’en démord pas.</p>
  </section>
  <section>
    <h2>Les goûts de chacun</h2>
    ${tastes}
  </section>`;
}

function glassmakerPages(content: GameContent): string {
  const row = (stopper: Stopper) => {
    const symbol = content.seals[stopper];
    return `
    <div class="seal">
      <figure>${icon(STOPPER_PATHS[stopper])}<figcaption>${STOPPER_LABELS[stopper]}</figcaption></figure>
      <span class="arrow">→</span>
      <figure class="symbol">${icon(SYMBOL_PATHS[symbol])}<figcaption>${SYMBOL_LABELS[symbol]}</figcaption></figure>
    </div>`;
  };
  const sealsPage = (title: string, stoppers: readonly Stopper[]) => `
  <section>
    <h2>${title}</h2>
    <div class="columns"><span>Bouchon</span><span>Signe</span></div>
    ${stoppers.map(row).join('')}
  </section>`;
  return `
  <section>
    <h2>Mes bouchons</h2>
    <p>Chaque carafe de la maison a son bouchon, et chaque bouchon a son signe.</p>
    <p>Sur les cadrans du cabinet à liqueurs, je n’ai gravé que les signes. Monsieur trouvait le reste trop facile.</p>
    <p class="aside">J’ai fourni plus de bouchons que la maison n’en utilise. On ne m’a jamais dit lesquels ont servi.</p>
  </section>
  ${sealsPage('Bouchons et signes', STOPPERS.slice(0, 4))}
  ${sealsPage('Bouchons et signes (suite)', STOPPERS.slice(4))}`;
}

export function notebookHtml(content: GameContent, player: Player, fontCss = ''): string {
  const pages = instructions + (player === 1 ? butlerPages(content) : glassmakerPages(content));
  return notebookDocument(player, NOTEBOOK_TITLES[player], pages, fontCss);
}

/** The frame shared by all notebooks: cover, page size and style. Each page is a <section>. */
export function notebookDocument(player: Player, title: string, pages: string, css: string): string {
  return `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>${title}</title>
<style>
@page { size: ${PAGE.widthMm}mm ${PAGE.heightMm}mm; margin: 0; }
* { box-sizing: border-box; margin: 0; }
body { font: 19px/1.45 'Josefin Sans', sans-serif; color: #f3e6cb; background: #0a2a22; }
section {
  position: relative; width: ${PAGE.widthMm}mm; height: ${PAGE.heightMm}mm; padding: 13mm 9mm 9mm;
  overflow: hidden; break-after: page; background: #0a2a22;
}
section:last-child { break-after: auto; }
section::before { content: ''; position: absolute; inset: 3.5mm; border: 1.5px solid #c79a58; pointer-events: none; }
h1, h2 { font-family: 'Limelight', serif; font-weight: 400; color: #e3b974; }
h1 { font-size: 40px; line-height: 1.15; }
h2 { font-size: 27px; line-height: 1.2; margin-bottom: 6mm; }
p { margin-bottom: 4.5mm; }
strong { font-weight: 600; color: #fff6e2; }
em { font-style: normal; font-weight: 600; color: #ffd486; }
.aside { font-size: 17px; color: #cdbd9c; border-top: 1px solid #c79a5888; padding-top: 4mm; margin-top: 8mm; }
ol { list-style: none; padding: 0; margin: 0 0 6mm; counter-reset: rank; }
li { counter-increment: rank; display: flex; align-items: center; gap: 4mm; padding: 2.1mm 0; font-size: 21px; font-weight: 600; }
li::before { content: counter(rank); font: 26px 'Limelight', serif; color: #e3b974; width: 7mm; text-align: center; }
.taste { margin-bottom: 5mm; }
.columns, .seal { display: grid; grid-template-columns: 1fr 9mm 1fr; align-items: center; text-align: center; }
.columns { grid-template-columns: 1fr 1fr; column-gap: 9mm; font-size: 17px; color: #cdbd9c; margin-bottom: 1mm; }
.seal { border-top: 1px solid #c79a5866; padding: 3mm 0 2mm; }
.seal svg { width: 17mm; height: 17mm; fill: #f3e6cb; display: block; margin: 0 auto 1.5mm; }
.seal .symbol svg { fill: #e3b974; }
.seal figcaption { font-weight: 600; }
.arrow { font-size: 28px; color: #c79a58; }
.cover { display: flex; flex-direction: column; justify-content: center; text-align: center; padding-top: 62mm; }
.sunburst { position: absolute; left: 10mm; top: 38mm; width: 70mm; height: 35mm; fill: #c79a58; }
.player { font-size: 24px; font-weight: 600; margin-bottom: 3mm; }
.warning { margin-top: 9mm; color: #cdbd9c; }
${css}
</style>
</head>
<body>${cover(player, title)}${pages}</body>
</html>`;
}

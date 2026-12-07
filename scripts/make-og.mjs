// Renders the 1200x630 social card with Playwright's Chromium and writes public/og.png.
// Fonts come from node_modules and src/assets as data: URIs, so nothing touches the network.
import { readFile, writeFile } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { site } from '../src/data/site.ts';
import { sealTilt } from '../src/lib/seal.ts';
import { SEAL_GLYPHS } from '../src/data/seal-glyphs.ts';
import { glyphRange } from './lib/og-glyph.mjs';

const GLYPH = '証';
// Derived from GLYPH, and fails if GLYPH is not in the seal font subset.
const GLYPH_RANGE = glyphRange(GLYPH, SEAL_GLYPHS);
const TARGET = 'public/og.png';
const faces = {
  latin: 'node_modules/@fontsource/shippori-mincho/files/shippori-mincho-latin-700-normal.woff2',
  glyphs: 'src/assets/fonts/shippori-mincho-700-seals.woff2',
  mono: 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-400-normal.woff2',
};
const uri = async (path) => `data:font/woff2;base64,${(await readFile(path)).toString('base64')}`;
const host = new URL(site.url).host;

const html = `<!doctype html>
<html><head><meta charset="utf-8"><style>
@font-face { font-family: 'Shippori Mincho'; font-weight: 700; src: url(${await uri(faces.latin)}) format('woff2'); unicode-range: U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+2000-206F, U+2074, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD; }
@font-face { font-family: 'Shippori Mincho'; font-weight: 700; src: url(${await uri(faces.glyphs)}) format('woff2'); unicode-range: ${GLYPH_RANGE}; }
@font-face { font-family: 'IBM Plex Mono'; font-weight: 400; src: url(${await uri(faces.mono)}) format('woff2'); }
:root { --navy: #0D3651; --flare: #EB313F; --silk: #FFF7AE; }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; background: var(--navy); color: var(--silk); position: relative; overflow: hidden; }
.name { white-space: nowrap; position: absolute; left: 96px; top: 235px; font: 700 76px/1.1 'Shippori Mincho', serif; }
.host { position: absolute; left: 100px; top: 345px; font: 400 26px/1 'IBM Plex Mono', monospace; letter-spacing: 0.12em; text-transform: uppercase; color: color-mix(in srgb, var(--silk) 78%, transparent); }
.seal { position: absolute; right: 120px; top: 215px; width: 200px; height: 200px; border-radius: 999px; background: var(--flare); color: var(--silk);
  display: grid; place-items: center; font: 700 96px/1 'Shippori Mincho', serif; transform: rotate(${sealTilt('og')}deg);
  box-shadow: 0 0 0 9px var(--navy), 0 0 0 12px var(--silk), 0 0 0 18px var(--navy), 0 0 0 21px var(--flare); }
</style></head><body>
<div class="name">${site.name}</div>
<div class="host">${host}</div>
<div class="seal" lang="ja">${GLYPH}</div>
</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const loaded = await page.evaluate(async (glyph) => {
    await document.fonts.load("700 96px 'Shippori Mincho'", 'Aé');
    await document.fonts.load("700 96px 'Shippori Mincho'", glyph);
    return {
      latin: document.fonts.check("700 96px 'Shippori Mincho'", 'Aé'),
      glyph: document.fonts.check("700 96px 'Shippori Mincho'", glyph),
      mono: document.fonts.check("400 26px 'IBM Plex Mono'", 'a'),
      statuses: [...document.fonts].map((f) => `${f.family}:${f.status}`),
    };
  }, GLYPH);
  const failed = [loaded.latin, loaded.glyph, loaded.mono].includes(false) || loaded.statuses.some((s) => s.endsWith(':error'));
  if (failed) throw new Error(`Fonts did not load: ${JSON.stringify(loaded)}`);
  await writeFile(TARGET, await page.screenshot({ type: 'png' }));
} finally {
  await browser.close();
}
console.log(`${TARGET} written`);

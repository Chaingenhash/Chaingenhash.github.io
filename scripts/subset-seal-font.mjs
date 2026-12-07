// Builds the committed seal font: the Shippori Mincho 700 glyphs the seals use, nothing else.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';
import * as fontkit from 'fontkit';
import subsetFont from 'subset-font';
import { SEAL_GLYPHS } from '../src/data/seal-glyphs.ts';

const SOURCE = 'node_modules/@fontsource/shippori-mincho/files/shippori-mincho-japanese-700-normal.woff2';
const TARGET = 'src/assets/fonts/shippori-mincho-700-seals.woff2';

const source = await readFile(SOURCE);
const face = fontkit.create(source);
const missing = SEAL_GLYPHS.filter((g) => !face.hasGlyphForCodePoint(g.codePointAt(0)));
if (missing.length > 0) {
  for (const g of missing) {
    console.error(`Source font has no glyph for ${g} (U+${g.codePointAt(0).toString(16).toUpperCase()})`);
  }
  process.exit(1);
}

const out = await subsetFont(source, SEAL_GLYPHS.join(''), { targetFormat: 'woff2' });
await mkdir(dirname(TARGET), { recursive: true });
await writeFile(TARGET, out);
console.log(`${TARGET}: ${out.length} bytes, ${SEAL_GLYPHS.length} glyphs`);

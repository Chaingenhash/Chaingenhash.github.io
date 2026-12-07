import { readFile, stat } from 'node:fs/promises';
import * as fontkit from 'fontkit';
import { expect, test } from 'vitest';
import { SEAL_GLYPHS } from '../../src/data/seal-glyphs';

const FONT = 'src/assets/fonts/shippori-mincho-700-seals.woff2';
const hex = (g: string) => g.codePointAt(0)!.toString(16).toUpperCase();

test('the shipped seal font covers every seal glyph and nothing more', async () => {
  const font = fontkit.create(await readFile(FONT)) as fontkit.Font;
  for (const g of SEAL_GLYPHS) expect(font.hasGlyphForCodePoint(g.codePointAt(0)!)).toBe(true);
  expect(font.hasGlyphForCodePoint('漢'.codePointAt(0)!)).toBe(false);
  expect((await stat(FONT)).size).toBeLessThan(40_000);
});

test('fonts.css declares exactly the seal code points', async () => {
  const css = await readFile('src/styles/fonts.css', 'utf8');
  for (const g of SEAL_GLYPHS) expect(css.toUpperCase()).toContain('U+' + hex(g));
  const range = /unicode-range:\s*([^;]+);/i.exec(css);
  expect(range).not.toBeNull();
  const listed = range![1].split(',').map((s) => s.trim().toUpperCase()).sort();
  expect(listed).toEqual(SEAL_GLYPHS.map((g) => 'U+' + hex(g)).sort());
});

import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { glyphRange } from '../../scripts/lib/og-glyph.mjs';
import { SEAL_GLYPHS } from '../../src/data/seal-glyphs';

test('the social card glyph range is derived from the glyph', () => {
  expect(glyphRange('証', SEAL_GLYPHS)).toBe('U+8A3C');
  expect(glyphRange('写', SEAL_GLYPHS)).toBe('U+5199');
});
test('a glyph outside the seal list is refused', () => {
  expect(() => glyphRange('漢', SEAL_GLYPHS)).toThrow(/not one of the seal glyphs/);
  expect(() => glyphRange('証証', SEAL_GLYPHS)).toThrow(/not one of the seal glyphs/);
});
test('make-og keeps no hand-written code point for the seal glyph', () => {
  const source = readFileSync('scripts/make-og.mjs', 'utf8');
  expect(source).toContain('glyphRange(GLYPH, SEAL_GLYPHS)');
  expect(source).not.toMatch(/U\+(?:5199|8A18|6574|7FD2|8A3C)/i);
});

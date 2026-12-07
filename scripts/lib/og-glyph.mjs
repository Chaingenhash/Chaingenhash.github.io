// The social card draws one seal glyph from the seal font subset, so it must be one of the seal glyphs.

/**
 * @param {string} glyph
 * @param {readonly string[]} allowed the seal glyphs (src/data/seal-glyphs.ts)
 * @returns {string} the CSS unicode-range for that glyph, e.g. "U+8A3C"
 */
export function glyphRange(glyph, allowed) {
  if (!allowed.includes(glyph)) {
    throw new Error(`social card glyph ${glyph} is not one of the seal glyphs (${allowed.join(' ')}): the seal font has no other`);
  }
  return `U+${glyph.codePointAt(0).toString(16).toUpperCase()}`;
}

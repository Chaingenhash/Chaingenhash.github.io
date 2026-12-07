import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { describe, expect, test } from 'vitest';

const root = join(import.meta.dirname, '..', '..');
const SPEC = ['#0d3651', '#eb313f', '#fff7ae'];
const TOKENS = join('src', 'styles', 'tokens.css');

const HEX = /#(?:[0-9a-fA-F]{8}|[0-9a-fA-F]{6}|[0-9a-fA-F]{4}|[0-9a-fA-F]{3})\b/g;
const FUNCS = /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch)\(/gi;
const NAMES =
  'aliceblue|antiquewhite|aqua|aquamarine|azure|beige|bisque|black|blanchedalmond|blue|blueviolet|brown|burlywood|cadetblue|chartreuse|chocolate|coral|cornflowerblue|cornsilk|crimson|cyan|darkblue|darkcyan|darkgoldenrod|darkgray|darkgreen|darkgrey|darkkhaki|darkmagenta|darkolivegreen|darkorange|darkorchid|darkred|darksalmon|darkseagreen|darkslateblue|darkslategray|darkslategrey|darkturquoise|darkviolet|deeppink|deepskyblue|dimgray|dimgrey|dodgerblue|firebrick|floralwhite|forestgreen|fuchsia|gainsboro|ghostwhite|gold|goldenrod|gray|green|greenyellow|grey|honeydew|hotpink|indianred|indigo|ivory|khaki|lavender|lavenderblush|lawngreen|lemonchiffon|lightblue|lightcoral|lightcyan|lightgoldenrodyellow|lightgray|lightgreen|lightgrey|lightpink|lightsalmon|lightseagreen|lightskyblue|lightslategray|lightslategrey|lightsteelblue|lightyellow|lime|limegreen|linen|magenta|maroon|mediumaquamarine|mediumblue|mediumorchid|mediumpurple|mediumseagreen|mediumslateblue|mediumspringgreen|mediumturquoise|mediumvioletred|midnightblue|mintcream|mistyrose|moccasin|navajowhite|navy|oldlace|olive|olivedrab|orange|orangered|orchid|palegoldenrod|palegreen|paleturquoise|palevioletred|papayawhip|peachpuff|peru|pink|plum|powderblue|purple|rebeccapurple|red|rosybrown|royalblue|saddlebrown|salmon|sandybrown|seagreen|seashell|sienna|silver|skyblue|slateblue|slategray|slategrey|snow|springgreen|steelblue|tan|teal|thistle|tomato|turquoise|violet|wheat|white|whitesmoke|yellow|yellowgreen';
const NAME = `(?<![\\w-])(?:${NAMES})(?![\\w-])`;
const PROPS =
  'color|background(?:-color)?|border(?:-[a-z]+)*-color|border(?:-[a-z]+)*|outline(?:-color)?|fill|stroke|stop-color|flood-color|lighting-color|text-decoration(?:-color)?|caret-color|accent-color|column-rule(?:-color)?|box-shadow|text-shadow|scrollbar-color';
// CSS declaration, also inside style="..." (quote counts as a boundary).
const NAMED_DECL = new RegExp(`(?:^|[;{\\s"'])(?:${PROPS})\\s*:[^;}"']*?${NAME}`, 'i');
// Presentation attribute such as fill="white".
const NAMED_ATTR = new RegExp(`\\b(?:fill|stroke|stop-color|flood-color|lighting-color|color)\\s*=\\s*["']\\s*${NAME}`, 'i');
const namedColour = (s: string) => NAMED_DECL.test(s) || NAMED_ATTR.test(s);
const FLARE_TEXT = /(^|[;{\s])color\s*:\s*var\(--flare\)/;

const hexes = (s: string) => s.match(HEX) ?? [];
const offSpec = (s: string) => hexes(s).filter((h) => !SPEC.includes(h.toLowerCase()));

function walk(dir: string, exts: string[]): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return walk(p, exts);
    return exts.some((x) => e.name.endsWith(x)) ? [p] : [];
  });
}

const sources = walk(join(root, 'src'), ['.css', '.astro']).map((p) => ({
  rel: relative(root, p),
  text: readFileSync(p, 'utf8'),
}));
// Content (Markdown) never carries inline styles. The hex rule does not apply: prose may say "#1234".
const markdown = walk(join(root, 'src'), ['.md']).map((p) => ({
  rel: relative(root, p),
  text: readFileSync(p, 'utf8'),
}));
const INLINE_STYLE = /<[a-z][^>]*\sstyle\s*=|<style[\s>]/i;
const svgs = walk(join(root, 'public'), ['.svg']).map((p) => ({
  rel: relative(root, p),
  text: readFileSync(p, 'utf8'),
}));

describe('detection helpers catch bad samples', () => {
  test('stray hex', () => {
    expect(offSpec('a { background: #123456; }')).toEqual(['#123456']);
    expect(offSpec('a { background: #0d3651; }')).toEqual([]);
  });
  test('colour functions', () => {
    expect(('a { color: rgb(1,2,3) }'.match(FUNCS) ?? []).length).toBe(1);
    expect(('a { color: hsl(1 2% 3%) }'.match(FUNCS) ?? []).length).toBe(1);
  });
  test('named colours', () => {
    expect(namedColour('a { color: red; }')).toBe(true);
    expect(namedColour('a { color: transparent; border: none; }')).toBe(false);
    expect(namedColour('a { color: var(--silk); }')).toBe(false);
    expect(namedColour('a { white-space: nowrap; font-family: Georgia, serif; }')).toBe(false);
    expect(namedColour('a { background: color-mix(in srgb, var(--silk) 66%, transparent); }')).toBe(false);
  });
  test('SVG presentation attributes', () => {
    expect(namedColour('<path fill="white" />')).toBe(true);
    expect(namedColour("<path stroke='red' />")).toBe(true);
    expect(namedColour('<path fill="var(--silk)" stroke="currentColor" />')).toBe(false);
    expect(namedColour('<path fill="none" />')).toBe(false);
  });
  test('inline style attributes', () => {
    expect(namedColour('<p style="color:red">x</p>')).toBe(true);
    expect(namedColour('<p style="margin:0;background-color: blue">x</p>')).toBe(true);
    expect(namedColour('<p style="color:var(--silk)">x</p>')).toBe(false);
  });
  test('shadow and scrollbar properties', () => {
    expect(namedColour('a { box-shadow: 0 0 4px black; }')).toBe(true);
    expect(namedColour('a { text-shadow: 1px 1px red; }')).toBe(true);
    expect(namedColour('a { scrollbar-color: gray transparent; }')).toBe(true);
    expect(namedColour('a { box-shadow: 0 0 0 3px var(--silk); }')).toBe(false);
  });
  test('inline styles in Markdown', () => {
    expect(INLINE_STYLE.test('<span style="color: var(--silk)">x</span>')).toBe(true);
    expect(INLINE_STYLE.test("<p class='a' style='margin:0'>x</p>")).toBe(true);
    expect(INLINE_STYLE.test('<style>p { margin: 0 }</style>')).toBe(true);
    expect(INLINE_STYLE.test('<STYLE type="text/css">')).toBe(true);
    expect(INLINE_STYLE.test('Issue #1234 changed the style of the report.')).toBe(false);
    expect(INLINE_STYLE.test('The styles= option and a <stylesheet> mention.')).toBe(false);
  });
  test('flare as text colour', () => {
    expect(FLARE_TEXT.test('a { color: var(--flare); }')).toBe(true);
    expect(FLARE_TEXT.test('a { background-color: var(--flare); }')).toBe(false);
    expect(FLARE_TEXT.test('a { border-color: var(--flare); }')).toBe(false);
  });
});

describe('palette lint', () => {
  test('there are source files to lint', () => {
    expect(sources.length).toBeGreaterThan(0);
  });

  test('hex literals only in tokens.css, and only the three spec values', () => {
    for (const f of sources) {
      if (f.rel === TOKENS) expect(offSpec(f.text), f.rel).toEqual([]);
      else expect(hexes(f.text), f.rel).toEqual([]);
    }
  });

  test('no rgb()/hsl() or named colours outside tokens.css', () => {
    for (const f of sources.filter((s) => s.rel !== TOKENS)) {
      expect(f.text.match(FUNCS) ?? [], f.rel).toEqual([]);
      expect(namedColour(f.text), f.rel).toBe(false);
    }
  });

  test('flare is never a text colour', () => {
    for (const f of sources) expect(FLARE_TEXT.test(f.text), f.rel).toBe(false);
  });

  test('Markdown under src/ has no inline style attribute or <style> element', () => {
    for (const f of markdown) expect(INLINE_STYLE.test(f.text), f.rel).toBe(false);
  });

  test('public SVGs use only the spec hex values', () => {
    for (const f of svgs) expect(offSpec(f.text), f.rel).toEqual([]);
  });
});

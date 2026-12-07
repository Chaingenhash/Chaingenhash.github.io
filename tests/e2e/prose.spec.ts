import { expect, test } from '@playwright/test';
import { discoverPages } from './site';

const pages = discoverPages();

// Markdown inside a silk sheet (blockquote) must be inked in navy tints, and a rule in prose must
// use a palette tint, never the browser's grey.
test('prose rules and sheet ink stay in the palette on every case page', async ({ page }) => {
  const found: { what: string; tint: string }[] = [];
  for (const path of pages.cases) {
    await page.goto(path);
    const onPage = await page.evaluate(() => {
      const tint = (c: string): 'navy' | 'silk' | 'other' => {
        if (/^rgba?\(13, 54, 81\b/.test(c) || /^color\(srgb 0\.0509\d* 0\.2117\d* 0\.3176\d*/.test(c)) return 'navy';
        if (/^rgba?\(255, 247, 174\b/.test(c) || /^color\(srgb 1 0\.9686\d* 0\.6823\d*/.test(c)) return 'silk';
        return 'other';
      };
      const out: { what: string; tint: string }[] = [];
      const add = (what: string, colour: string) => out.push({ what, tint: tint(colour) });
      for (const li of document.querySelectorAll('.prose blockquote li')) add('quoted list marker', getComputedStyle(li, '::marker').color);
      for (const th of document.querySelectorAll('.prose blockquote th')) {
        add('quoted th text', getComputedStyle(th).color);
        add('quoted th rule', getComputedStyle(th).borderBottomColor);
      }
      for (const td of document.querySelectorAll('.prose blockquote td')) add('quoted td rule', getComputedStyle(td).borderBottomColor);
      for (const hr of document.querySelectorAll('.prose hr')) {
        const s = getComputedStyle(hr);
        const quoted = hr.closest('blockquote') !== null;
        add(quoted ? 'quoted hr' : 'hr', s.borderTopColor);
        if (s.borderTopStyle !== 'solid') out.push({ what: 'hr style', tint: s.borderTopStyle });
        for (const side of ['Right', 'Bottom', 'Left'] as const) {
          if (s[`border${side}Style`] !== 'none') out.push({ what: `hr ${side} border`, tint: s[`border${side}Style`] });
        }
      }
      return out;
    });
    found.push(...onPage.map((f) => ({ ...f, what: `${path} ${f.what}` })));
  }
  test.skip(found.length === 0, 'no case page has rules, quoted lists or quoted tables');
  for (const f of found) {
    const what = f.what.slice(f.what.indexOf(' ') + 1);
    const expected = what.startsWith('quoted') ? 'navy' : what === 'hr' ? 'silk' : 'none';
    expect(f, f.what).toEqual({ what: f.what, tint: expected });
  }
});

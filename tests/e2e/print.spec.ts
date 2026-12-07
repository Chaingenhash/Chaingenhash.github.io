import { expect, test, type Page } from '@playwright/test';
import { discoverPages } from './site';

const pages = discoverPages();
const NAVY = 'rgb(13, 54, 81)';

/** Every visible element that holds text itself and whose text is silk with no painted ground behind it. */
async function silkOnNothing(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const isSilk = (c: string) => /^rgba?\(255, 247, 174\b/.test(c) || /^color\(srgb 1 0\.968\d* 0\.682\d*/.test(c);
    const painted = (c: string) => c !== 'transparent' && !/^rgba\(.*, 0\)$/.test(c) && !/ \/ 0\)$/.test(c);
    const bad: string[] = [];
    for (const el of document.querySelectorAll<HTMLElement>('body *')) {
      const hasText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent!.trim() !== '');
      if (!hasText || el.getClientRects().length === 0) continue;
      if (!isSilk(getComputedStyle(el).color)) continue;
      let ground: Element | null = el;
      while (ground && !painted(getComputedStyle(ground).backgroundColor)) ground = ground.parentElement;
      if (!ground) bad.push(`${el.tagName.toLowerCase()}.${el.className}: ${el.textContent!.trim().slice(0, 40)}`);
    }
    return bad;
  });
}

test.describe('print', () => {
  // A short viewport, so seals start below the fold and the stamp script marks them pending.
  test.use({ viewport: { width: 1280, height: 500 } });

  for (const path of ['/', ...pages.cases.slice(0, 1)]) {
    test(`${path} prints navy ink on no ground, with every seal visible`, async ({ page }) => {
      await page.goto(path);
      await page.emulateMedia({ media: 'print' });
      expect(await page.evaluate(() => getComputedStyle(document.body).color)).toBe(NAVY);
      expect(await page.evaluate(() => getComputedStyle(document.documentElement).backgroundColor)).toMatch(/^rgba\(0, 0, 0, 0\)$|^transparent$/);
      expect(await silkOnNothing(page)).toEqual([]);
      const seals = await page.locator('.seal').evaluateAll((els) =>
        els.map((el) => ({ opacity: getComputedStyle(el).opacity, adjust: getComputedStyle(el).printColorAdjust })),
      );
      for (const s of seals) expect(s).toEqual({ opacity: '1', adjust: 'exact' });
    });
  }
});

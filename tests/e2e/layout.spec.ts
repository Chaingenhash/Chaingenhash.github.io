import { expect, test } from '@playwright/test';
import { discoverPages } from './site';

const pages = discoverPages();
const layoutPages = [pages.home, ...pages.cases];

for (const width of [320, 360, 768, 1440]) {
  for (const path of layoutPages) {
    test(`no horizontal overflow at ${width}px: ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const { scrollWidth, clientWidth } = await page.evaluate(() => ({
        scrollWidth: document.documentElement.scrollWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      expect(scrollWidth).toBeLessThanOrEqual(clientWidth);
    });
  }
}

test('content column stays within 1080px at 1440px', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('/');
  const col = page.locator('[data-section="cases"] .col');
  test.skip((await col.count()) === 0, 'this build has no cases section');
  const box = await col.first().boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width).toBeLessThanOrEqual(1080);
});

for (const width of [320, 1440]) {
  test(`seal and caption never overlap the case title at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const sheets = page.locator('[data-case]');
    test.skip((await sheets.count()) === 0, 'this build has no case sheets');
    const rects = await sheets.evaluateAll((els) =>
      els.map((el) => {
        const box = (selector: string) => {
          const r = el.querySelector(selector)!.getBoundingClientRect();
          return { left: r.left, right: r.right, top: r.top, bottom: r.bottom };
        };
        return {
          slug: el.getAttribute('data-case'),
          title: box('.case-title'),
          seal: box('.seal'),
          caption: box('.seal-caption'),
        };
      }),
    );
    type Rect = (typeof rects)[number]['title'];
    const intersects = (a: Rect, b: Rect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
    for (const r of rects) {
      expect(intersects(r.seal, r.title), `seal overlaps title in ${r.slug}`).toBe(false);
      expect(intersects(r.caption, r.title), `caption overlaps title in ${r.slug}`).toBe(false);
    }
  });
}

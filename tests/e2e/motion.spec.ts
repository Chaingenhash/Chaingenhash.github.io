import { expect, test } from '@playwright/test';

test.describe('default motion', () => {
  test.use({ viewport: { width: 1280, height: 500 } });

  test('a seal below the fold is struck once when it scrolls into view, and stays struck', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html.js')).toHaveCount(1);
    const pendingIndex = await page.locator('.seal').evaluateAll((els) => els.findIndex((el) => el.getAttribute('data-stamp') === 'pending'));
    if (pendingIndex === -1) {
      test.skip(true, 'no seal starts outside the viewport on this page');
    }
    const seal = page.locator('.seal').nth(pendingIndex);
    await expect(seal).toHaveAttribute('data-stamp', 'pending');
    await seal.scrollIntoViewIfNeeded();
    await expect(seal).toHaveAttribute('data-stamp', 'struck');
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await expect(seal).toHaveAttribute('data-stamp', 'struck');
  });
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('no seal is animated and every seal is fully opaque', async ({ page }) => {
    await page.goto('/');
    const seals = await page.locator('.seal').evaluateAll((els) =>
      els.map((el) => ({ stamp: el.getAttribute('data-stamp'), opacity: getComputedStyle(el).opacity })),
    );
    test.skip(seals.length === 0, 'this build has no seals');
    for (const s of seals) {
      expect(s.stamp).toBeNull();
      expect(s.opacity).toBe('1');
    }
  });
});

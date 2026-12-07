import { expect, test } from '@playwright/test';
import { discoverPages } from './site';

test.use({ javaScriptEnabled: false });

test('every seal is fully opaque without JavaScript', async ({ page }) => {
  await page.goto('/');
  const opacities = await page.locator('.seal').evaluateAll((els) => els.map((el) => getComputedStyle(el).opacity));
  expect(opacities.every((o) => o === '1')).toBe(true);
});

test('the first case link leads to a page with four sections without JavaScript', async ({ page }) => {
  test.skip(discoverPages().cases.length === 0, 'this build has no case pages');
  await page.goto('/');
  await page.locator('a[href^="/cases/"]').first().click();
  await expect(page).toHaveURL(/\/cases\/[^/]+\/$/);
  await expect(page.locator('h2')).toHaveCount(4);
});

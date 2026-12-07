import { expect, test, type Page } from '@playwright/test';

async function focusState(page: Page) {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el) return null;
    const style = getComputedStyle(el);
    return {
      text: el.textContent?.trim() ?? '',
      href: el.getAttribute('href'),
      outlineStyle: style.outlineStyle,
      outlineWidth: parseFloat(style.outlineWidth),
      inMain: !!el.closest('#main'),
      isMain: el.id === 'main',
    };
  });
}

test('the skip link is first, and activating it moves focus into main', async ({ page }) => {
  await page.goto('/');
  await page.keyboard.press('Tab');
  const skip = page.getByRole('link', { name: 'Skip to content' });
  await expect(skip).toBeFocused();
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await focusState(page))?.inMain).toBe(true);
});

test('Tab reaches the skip link, then every header link in order (site name, then nav), each with a visible focus indicator', async ({ page }) => {
  await page.goto('/');
  // The site name link precedes the nav in the DOM, so it takes a Tab stop of its own.
  const headerHrefs = await page.locator('.site-header a').evaluateAll((els) => els.map((el) => el.getAttribute('href')));
  expect(await page.locator('nav a').count()).toBeGreaterThan(0);
  const expected = [{ href: '#main' }, ...headerHrefs.map((href) => ({ href }))];
  for (const { href } of expected) {
    await page.keyboard.press('Tab');
    await expect.poll(async () => (await focusState(page))?.href).toBe(href);
    const state = await focusState(page);
    expect(state!.outlineStyle, `outline style on ${href}`).not.toBe('none');
    expect(state!.outlineWidth, `outline width on ${href}`).toBeGreaterThan(0);
  }
});

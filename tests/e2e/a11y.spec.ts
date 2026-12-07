import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { discoverPages } from './site';

const pages = discoverPages();

// Seals that are still waiting for their stamp are invisible, and axe skips or misjudges hidden
// content. Reduced motion makes the script leave every seal alone, so every page is audited in its
// final, fully visible state.
test.use({ reducedMotion: 'reduce' });

for (const width of [1280, 360]) {
  for (const path of pages.all) {
    test(`no WCAG 2.1 AA violations at ${width}px: ${path}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      expect(results.violations).toEqual([]);
    });
  }
}

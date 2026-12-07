import { expect, test, type Page } from '@playwright/test';
import { discoverPages } from './site';

const pages = discoverPages();

async function requestUrls(page: Page, path: string): Promise<string[]> {
  const urls: string[] = [];
  page.on('request', (request) => urls.push(request.url()));
  await page.goto(path);
  // Scroll through the whole page so lazily requested assets are included.
  await page.evaluate(async () => {
    for (let y = 0; y < document.documentElement.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await new Promise(requestAnimationFrame);
    }
    window.scrollTo(0, document.documentElement.scrollHeight);
  });
  await page.waitForLoadState('networkidle');
  return urls;
}

function foreignUrls(urls: string[], origin: string): string[] {
  return urls.filter((u) => !u.startsWith('data:') && new URL(u).origin !== origin);
}

test('every request from the home page stays on the page origin', async ({ page }) => {
  const urls = await requestUrls(page, '/');
  expect(urls.length).toBeGreaterThan(0);
  expect(foreignUrls(urls, new URL(page.url()).origin)).toEqual([]);
});

test('every request from a case page stays on the page origin', async ({ page }) => {
  test.skip(pages.cases.length === 0, 'this build has no case pages');
  const urls = await requestUrls(page, pages.cases[0]);
  expect(urls.length).toBeGreaterThan(0);
  expect(foreignUrls(urls, new URL(page.url()).origin)).toEqual([]);
});

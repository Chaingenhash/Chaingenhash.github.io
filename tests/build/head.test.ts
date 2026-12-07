import { readFile } from 'node:fs/promises';
import { parse, type HTMLElement } from 'node-html-parser';
import { describe, expect, test } from 'vitest';
import { buildFixture } from './helpers';

const ORIGIN = 'https://chaingenhash.github.io';

async function page(path: string): Promise<HTMLElement> {
  const { outDir, code, output } = await buildFixture('content-all');
  expect(code, output).toBe(0);
  return parse(await readFile(`${outDir}/${path}`, 'utf8'));
}

const meta = (root: HTMLElement, key: string, attr = 'property') =>
  root.querySelector(`meta[${attr}="${key}"]`)?.getAttribute('content');

function expectShared(root: HTMLElement) {
  const icon = root.querySelector('link[rel="icon"]')!;
  expect(icon.getAttribute('href')).toBe('/favicon.svg');
  expect(icon.getAttribute('type')).toBe('image/svg+xml');
  expect(meta(root, 'og:title')).toBe(root.querySelector('title')!.text);
  expect(meta(root, 'og:description')).toBe(meta(root, 'description', 'name'));
  expect(meta(root, 'og:image')).toBe(`${ORIGIN}/og.png`);
  expect(meta(root, 'og:type')).toBe('website');
  expect(meta(root, 'twitter:card', 'name')).toBe('summary_large_image');
}

describe('head meta in the content-all build', () => {
  test('home page', async () => {
    const root = await page('index.html');
    expectShared(root);
    expect(root.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe(`${ORIGIN}/`);
  });

  test('a case page', async () => {
    const root = await page('cases/alpha/index.html');
    expectShared(root);
    expect(root.querySelector('link[rel="canonical"]')!.getAttribute('href')).toBe(`${ORIGIN}/cases/alpha/`);
    expect(meta(root, 'og:title')).toContain(' · ');
  });

  test('the 404 page has the shared tags but claims no canonical URL', async () => {
    const root = await page('404.html');
    expectShared(root);
    expect(root.querySelector('link[rel="canonical"]')).toBeNull();
  });
});

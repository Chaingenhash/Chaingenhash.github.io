import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { parse } from 'node-html-parser';
import { expect, test } from 'vitest';
import { CASE_HEADINGS } from '../../src/lib/case-body';
import { buildFixture } from './helpers';

test('every published case has a page with the four sections in order', async () => {
  const { outDir } = await buildFixture('content-all');
  for (const slug of ['alpha', 'beta', 'katazuke', 'delta', 'epsilon']) {
    const root = parse(await readFile(`${outDir}/cases/${slug}/index.html`, 'utf8'));
    expect(root.querySelectorAll('main h2').map(h => h.text.trim())).toEqual([...CASE_HEADINGS]);
    expect(root.querySelectorAll('h1').length).toBe(1);
    expect(root.querySelector('.seal [lang="ja"]')!.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.seal-caption')!.text.trim().length).toBeGreaterThan(0);
  }
});
test('repository link and metric appear only when the case has them', async () => {
  const { outDir } = await buildFixture('content-all');
  const alpha = parse(await readFile(`${outDir}/cases/alpha/index.html`, 'utf8'));
  const eps = parse(await readFile(`${outDir}/cases/epsilon/index.html`, 'utf8'));
  expect(alpha.querySelector('[data-repo]')).not.toBeNull();
  expect(alpha.querySelector('[data-metric]')).not.toBeNull();
  expect(eps.querySelector('[data-repo]')).toBeNull();
  expect(eps.querySelector('[data-metric]')).toBeNull();
});
test('pager stops at the ends; unpublished cases have no page', async () => {
  const all = (await buildFixture('content-all')).outDir;
  const first = parse(await readFile(`${all}/cases/alpha/index.html`, 'utf8'));
  expect(first.querySelector('[data-pager="prev"]')).toBeNull();
  expect(first.querySelector('[data-pager="next"]')!.getAttribute('href')).toBe('/cases/beta/');
  const one = (await buildFixture('content-one')).outDir;
  expect(existsSync(`${one}/cases/alpha`)).toBe(false);
});
test('404 page exists and links home', async () => {
  const { outDir } = await buildFixture('content-zero');
  expect(parse(await readFile(`${outDir}/404.html`, 'utf8')).querySelector('a[href="/"]')).not.toBeNull();
});

// Not in the brief: the alpha fixture carries every Markdown element a real case uses, so the prose styles meet built output.
test('the alpha case body renders a table, a blockquote and a code block', async () => {
  const { outDir } = await buildFixture('content-all');
  const alpha = parse(await readFile(`${outDir}/cases/alpha/index.html`, 'utf8'));
  for (const tag of ['table', 'blockquote', 'pre']) expect(alpha.querySelector(`main ${tag}`), tag).not.toBeNull();
  // A syntax highlighter would paint the code block in colours outside the palette.
  expect(alpha.querySelectorAll('main pre, main pre *').filter(el => el.hasAttribute('style'))).toEqual([]);
});

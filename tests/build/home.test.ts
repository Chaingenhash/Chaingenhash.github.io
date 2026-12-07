import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';
import { CASE_HEADINGS } from '../../src/lib/case-body';
import { buildFixture, home } from './helpers';

test('all cases published', async () => {
  const root = await home('content-all');
  expect(root.querySelectorAll('[data-section]').map(s => s.getAttribute('data-section')))
    .toEqual(['hero', 'cases', 'career', 'process', 'stack', 'contact']);
  const cases = root.querySelectorAll('[data-case]');
  expect(cases.map(c => c.getAttribute('data-case'))).toEqual(['alpha', 'beta', 'katazuke', 'delta', 'epsilon']);
  expect(cases.map(c => c.querySelector('[data-case-number]')!.text.trim())).toEqual(['01', '02', '03', '04', '05']);
  expect(cases.filter(c => c.hasAttribute('data-featured')).map(c => c.getAttribute('data-case'))).toEqual(['alpha']);
  expect(cases[0].querySelectorAll('[data-question]').map(q => q.text.trim())).toEqual([...CASE_HEADINGS]);
  expect(root.querySelector('[data-katazuke-pointer]')).not.toBeNull();
  expect(cases.every(c => c.querySelector('a[href^="/cases/"]'))).toBe(true);
});
test('optional fields leave nothing behind', async () => {
  const root = await home('content-all');
  const eps = root.querySelector('[data-case="epsilon"]')!;
  expect(eps.querySelector('[data-repo]')).toBeNull();
  expect(eps.querySelector('[data-metric]')).toBeNull();
});
test('one case published', async () => {
  const root = await home('content-one');
  const cases = root.querySelectorAll('[data-case]');
  expect(cases.length).toBe(1);
  expect(cases[0].querySelector('[data-case-number]')!.text.trim()).toBe('01');
  expect(cases[0].hasAttribute('data-featured')).toBe(true);
  expect(root.querySelector('[data-katazuke-pointer]')).toBeNull();
});
test('no cases published', async () => {
  const root = await home('content-zero');
  expect(root.querySelector('[data-section="cases"]')).toBeNull();
  expect(root.querySelectorAll('nav a').map(a => a.text.trim())).toEqual(['Career', 'Process', 'Stack', 'Contact']);
});
test('missing hero or career fails the build with the reason', async () => {
  const a = await buildFixture('content-no-hero');
  expect(a.code).not.toBe(0);
  expect(a.output).toContain('Cannot build: hero content is missing');
  const b = await buildFixture('content-no-career');
  expect(b.code).not.toBe(0);
  expect(b.output).toContain('Cannot build: career content is missing');
});
test('missing hero fails the build even with NODE_ENV=development', async () => {
  const r = await buildFixture('content-no-hero@node-env-development');
  expect(r.code).not.toBe(0);
  expect(r.output).toContain('Cannot build: hero content is missing');
});
test('a case that breaks the four-heading rule fails the build and names the case', async () => {
  const r = await buildFixture('content-bad-case');
  expect(r.code).not.toBe(0);
  expect(r.output).toContain('beta: expected H2 headings');
});
test('headings are checked as rendered: setext, indented and stray # forms fail and are each named', async () => {
  const r = await buildFixture('content-bad-headings');
  expect(r.code).not.toBe(0);
  expect(r.output).toContain('setext: expected H2 headings');
  expect(r.output).toContain('indented: expected H2 headings');
  expect(r.output).toContain('stray: expected H2 headings');
  expect(r.output).toMatch(/H1.*Fixture stray title/);
});
test('a seal glyph outside the fixed list fails the build', async () => {
  const r = await buildFixture('content-bad-glyph');
  expect(r.code).not.toBe(0);
  expect(r.output).toContain('seal');
});

// Not in the brief: section labels are numbered by the visible sections, so hiding one leaves no gap.
test('section labels count only the sections shown', async () => {
  const label = (root: Awaited<ReturnType<typeof home>>) =>
    root.querySelectorAll('[data-section-label]').map(l => l.text.trim());
  expect(label(await home('content-all')))
    .toEqual(['01 · Cases', '02 · Career', '03 · Process', '04 · Stack', '05 · Contact']);
  expect(label(await home('content-zero')))
    .toEqual(['01 · Career', '02 · Process', '03 · Stack', '04 · Contact']);
});

test('the Cases framing sentence renders only when home/cases.md exists', async () => {
  const all = await home('content-all');
  const intro = all.querySelector('#cases [data-cases-intro]');
  expect(intro?.tagName).toBe('P');
  expect(intro!.classList.contains('section-sub')).toBe(true);
  expect(intro!.text.trim()).toBe('Fixture cases framing sentence. Not real content.');
  const one = await home('content-one');
  expect(one.querySelector('[data-section="cases"]')).not.toBeNull();
  expect(one.querySelector('[data-cases-intro]')).toBeNull();
  expect(one.text).not.toContain('Missing content');
});
test('the Career sub-line renders under the Career title', async () => {
  for (const name of ['content-all', 'content-zero']) {
    const sub = (await home(name)).querySelector('#career-title + p.section-sub');
    expect(sub?.text.trim(), name).toBe('Why I can tell when generated code is wrong.');
  }
});

// Older browsers drop a `content` declaration with alt text, so a plain one must come first and survive the build.
test('the nav separator keeps a plain content fallback before the alt-text form', async () => {
  const { outDir } = await buildFixture('content-all');
  const dir = join(outDir, '_astro');
  const css = readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => readFileSync(join(dir, f), 'utf8')).join('\n')
    + readFileSync(join(outDir, 'index.html'), 'utf8');
  expect(css).toMatch(/content:\s*["']·["'];\s*content:\s*["']·["']\s*\/\s*["']["']/);
});

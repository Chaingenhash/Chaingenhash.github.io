import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { checkLinks } from '../../scripts/check-links.mjs';

let dir: string;
beforeEach(() => { dir = mkdtempSync(join(tmpdir(), 'check-links-')); });
afterEach(() => { rmSync(dir, { recursive: true, force: true }); });
const put = (rel: string, body: string) => {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), body);
};
const page = (body: string) => `<!doctype html><html><head><link rel="canonical" href="https://example.invalid/"></head><body>${body}</body></html>`;

describe('checkLinks', () => {
  test('a clean site passes and counts what it checked', () => {
    put('index.html', page('<a href="/about/#team">About</a><a href="https://example.invalid/elsewhere">Away</a><img src="/a.png" alt=""><a href="mailto:x@example.invalid">Mail</a>'));
    put('about/index.html', page('<h2 id="team">Team</h2><a href="../">Home</a>'));
    put('a.png', 'x');
    const r = checkLinks(dir);
    expect(r.problems).toEqual([]);
    expect(r.checked).toBeGreaterThan(0);
  });
  test('a site-relative link that resolves to nothing, or a missing fragment, is a problem', () => {
    put('index.html', page('<a href="/nowhere/">x</a><a href="#missing">y</a>'));
    expect(checkLinks(dir).problems).toEqual([
      'index.html: /nowhere/ does not resolve to a file',
      'index.html: #missing has no element with id "missing"',
    ]);
  });
  test('a remote <img> is caught', () => {
    put('index.html', page('<img src="https://cdn.example.invalid/a.png" alt="">'));
    expect(checkLinks(dir).problems).toEqual([
      'index.html: <img src> loads https://cdn.example.invalid/a.png from another origin',
    ]);
  });
  test.each([
    ['<img srcset="/a.png 1x, //cdn.example.invalid/a@2x.png 2x" alt="">', 'img srcset'],
    ['<video poster="https://cdn.example.invalid/p.png"></video>', 'video poster'],
    ['<script src="https://cdn.example.invalid/x.js"></script>', 'script src'],
    ['<iframe src="https://example.invalid/embed"></iframe>', 'iframe src'],
    ['<link rel="stylesheet" href="https://fonts.example.invalid/x.css">', 'link href'],
    ['<link rel="icon" href="http://example.invalid/i.svg">', 'link href'],
    ['<picture><source srcset="https://cdn.example.invalid/a.avif"></picture>', 'source srcset'],
    ['<audio src="https://cdn.example.invalid/a.mp3"></audio>', 'audio src'],
    ['<embed src="https://cdn.example.invalid/a.swf">', 'embed src'],
  ])('a cross-origin resource is caught: %s', (html, where) => {
    put('index.html', page(html));
    const { problems } = checkLinks(dir);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain(`<${where}>`);
  });
  test('ordinary links, the canonical link and data: URIs are allowed', () => {
    put('index.html', page('<a href="https://example.invalid/">x</a><img src="data:image/png;base64,AAAA" alt="">'));
    expect(checkLinks(dir).problems).toEqual([]);
  });
  test('the command exits 1 on a problem and 0 when clean', () => {
    const script = resolve('scripts/check-links.mjs');
    put('index.html', page('<img src="https://cdn.example.invalid/a.png" alt="">'));
    const bad = spawnSync('node', [script, dir], { encoding: 'utf8' });
    expect(bad.status).toBe(1);
    expect(bad.stdout).toContain('another origin');
    put('index.html', page('<a href="/">home</a>'));
    const good = spawnSync('node', [script, dir], { encoding: 'utf8' });
    expect(good.status, good.stdout + good.stderr).toBe(0);
    expect(spawnSync('node', [script, join(dir, 'missing')], { encoding: 'utf8' }).status).toBe(2);
  });
});

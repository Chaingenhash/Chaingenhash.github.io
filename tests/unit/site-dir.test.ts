import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { ensureSiteDir } from '../e2e/site';

let base: string;
beforeEach(() => { base = mkdtempSync(join(tmpdir(), 'site-dir-')); });
afterEach(() => { rmSync(base, { recursive: true, force: true }); });

test('SITE_DIR pointing at a missing directory throws, names the build command, creates nothing', () => {
  const dir = join(base, 'dist');
  expect(() => ensureSiteDir({ SITE_DIR: dir })).toThrow(/pnpm build/);
  expect(existsSync(dir)).toBe(false);
});
test('SITE_DIR pointing at a directory without index.html throws', () => {
  const dir = join(base, 'dist');
  mkdirSync(dir);
  expect(() => ensureSiteDir({ SITE_DIR: dir })).toThrow(/index\.html is missing/);
});
test('SITE_DIR pointing at a built site is accepted', () => {
  const dir = join(base, 'dist');
  mkdirSync(dir);
  writeFileSync(join(dir, 'index.html'), '<!doctype html>');
  expect(() => ensureSiteDir({ SITE_DIR: dir })).not.toThrow();
});

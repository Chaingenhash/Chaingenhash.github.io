import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { guardDrafts } from '../../integrations/guard-drafts.mjs';

const REFUSAL = 'PREVIEW_DRAFTS is set: refusing to build. Drafts must never reach a production build.';

let cwd: string;
beforeEach(() => { cwd = mkdtempSync(join(tmpdir(), 'guard-drafts-')); });
afterEach(() => { rmSync(cwd, { recursive: true, force: true }); });

function put(rel: string) {
  const file = join(cwd, rel);
  mkdirSync(join(file, '..'), { recursive: true });
  writeFileSync(file, '---\n---\n');
}
function run(command: string, env: Record<string, string | undefined>) {
  const hook = guardDrafts({ env, cwd }).hooks['astro:config:setup'] as (o: { command: string; updateConfig: (c: unknown) => void }) => void;
  const configs: unknown[] = [];
  hook({ command, updateConfig: (c) => configs.push(c) });
  return configs;
}

test('a build with PREVIEW_DRAFTS set is refused', () => {
  expect(() => run('build', { PREVIEW_DRAFTS: '1' })).toThrow(REFUSAL);
});
test('a slug present in both roots is refused in preview', () => {
  put('src/content/cases/alpha.md');
  put('.private/drafts/cases/alpha.md');
  expect(() => run('dev', { PREVIEW_DRAFTS: '1' })).toThrow(
    'Draft and approved copy both exist for "alpha": src/content/cases/alpha.md, .private/drafts/cases/alpha.md. Approve or delete the draft.',
  );
});
test('preview without duplicates passes', () => {
  put('src/content/cases/alpha.md');
  put('.private/drafts/cases/beta.md');
  put('.private/drafts/home/hero.md');
  expect(() => run('dev', { PREVIEW_DRAFTS: '1' })).not.toThrow();
});
test('a build without PREVIEW_DRAFTS passes', () => {
  expect(() => run('build', {})).not.toThrow();
});
test('the same slug in two different collections is not a duplicate', () => {
  put('src/content/cases/foo.md');
  put('.private/drafts/career/foo.md');
  expect(() => run('dev', { PREVIEW_DRAFTS: '1' })).not.toThrow();
});
test('a case or career entry named hero or process is not a duplicate of the home files', () => {
  put('src/content/home/hero.md');
  put('src/content/home/process.md');
  put('.private/drafts/cases/hero.md');
  put('.private/drafts/career/process.md');
  expect(() => run('dev', { PREVIEW_DRAFTS: '1' })).not.toThrow();
});
test('the Cases framing file is guarded like the other home files', () => {
  put('src/content/home/cases.md');
  put('.private/drafts/home/cases.md');
  expect(() => run('dev', { PREVIEW_DRAFTS: '1' })).toThrow('Draft and approved copy both exist for "cases"');
});
test('the Cases framing file is not a duplicate of a case or of the cases folder', () => {
  put('src/content/home/cases.md');
  put('.private/drafts/cases/cases.md');
  expect(() => run('dev', { PREVIEW_DRAFTS: '1' })).not.toThrow();
});
test('the running Astro command is passed to the content loader', () => {
  expect(run('build', {})).toEqual([{ vite: { define: { 'import.meta.env.ASTRO_COMMAND': '"build"' } } }]);
  expect(run('dev', {})).toEqual([{ vite: { define: { 'import.meta.env.ASTRO_COMMAND': '"dev"' } } }]);
});

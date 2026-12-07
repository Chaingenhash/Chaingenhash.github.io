import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';

const script = resolve('scripts/install-hooks.mjs');
const BODY = '#!/bin/sh\nexec pnpm check:private\n';
let base: string;
beforeEach(() => { base = realpathSync(mkdtempSync(join(tmpdir(), 'install-hooks-'))); });
afterEach(() => { rmSync(base, { recursive: true, force: true }); });

// Global and system git config are ignored, so a personal core.hooksPath cannot leak in.
const isolated = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
const git = (cwd: string, ...args: string[]) => {
  const r = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', ...args], { cwd, encoding: 'utf8', env: isolated });
  expect(r.status, r.stderr).toBe(0);
};
const install = (cwd: string, env: NodeJS.ProcessEnv = isolated) => spawnSync('node', [script], { cwd, encoding: 'utf8', env });
const repo = () => {
  const dir = join(base, 'repo');
  mkdirSync(dir);
  git(dir, 'init', '-q');
  return dir;
};
const hookOf = (dir: string) => join(dir, '.git/hooks/pre-push');

test('a fresh repo gets the hook with the exact body and mode 755', () => {
  const dir = repo();
  const r = install(dir);
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toBe('');
  expect(readFileSync(hookOf(dir), 'utf8')).toBe(BODY);
  expect(statSync(hookOf(dir)).mode & 0o777).toBe(0o755);
});
test('a run from a subdirectory installs into the same hooks directory', () => {
  const dir = repo();
  mkdirSync(join(dir, 'a/b'), { recursive: true });
  expect(install(join(dir, 'a/b')).status).toBe(0);
  expect(readFileSync(hookOf(dir), 'utf8')).toBe(BODY);
  expect(existsSync(join(dir, 'a/b/.git'))).toBe(false);
});
test('a linked worktree installs into the shared hooks directory', () => {
  const dir = repo();
  git(dir, 'commit', '-q', '--allow-empty', '-m', 'init');
  const wt = join(base, 'wt');
  git(dir, 'worktree', 'add', '-q', wt, '-b', 'other');
  expect(statSync(join(wt, '.git')).isFile()).toBe(true);
  expect(install(wt).status).toBe(0);
  expect(readFileSync(hookOf(dir), 'utf8')).toBe(BODY);
});
test('outside a repository it exits 0 and writes nothing', () => {
  const dir = join(base, 'plain');
  mkdirSync(dir);
  const r = install(dir);
  expect(r.status).toBe(0);
  expect(r.stdout + r.stderr).toBe('');
  expect(existsSync(join(dir, '.git'))).toBe(false);
});
test('an existing different pre-push is left untouched with one warning', () => {
  const dir = repo();
  mkdirSync(join(dir, '.git/hooks'), { recursive: true });
  writeFileSync(hookOf(dir), '#!/bin/sh\necho mine\n');
  const r = install(dir);
  expect(r.status).toBe(0);
  expect(r.stderr.trim().split('\n').length).toBe(1);
  expect(readFileSync(hookOf(dir), 'utf8')).toBe('#!/bin/sh\necho mine\n');
});
test('a global core.hooksPath outside the repository is left alone, with one line saying so', () => {
  const dir = repo();
  const shared = join(base, 'global-hooks');
  mkdirSync(shared);
  const globalConfig = join(base, 'gitconfig');
  writeFileSync(globalConfig, `[core]\n\thooksPath = ${shared}\n`);
  const r = install(dir, { ...isolated, GIT_CONFIG_GLOBAL: globalConfig });
  expect(r.status).toBe(0);
  expect((r.stdout + r.stderr).trim().split('\n')).toHaveLength(1);
  expect(r.stdout + r.stderr).toMatch(/outside this repository/);
  expect(existsSync(join(shared, 'pre-push'))).toBe(false);
  expect(existsSync(hookOf(dir))).toBe(false);
});

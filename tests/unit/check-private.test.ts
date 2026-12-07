import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

// Invented names only. Every repository is a throwaway in a temp directory, with global and
// system git config ignored and a throwaway identity.
const script = resolve('scripts/check-private.mjs');
const gitEnv = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
let cwd: string;
beforeEach(() => { cwd = realpathSync(mkdtempSync(join(tmpdir(), 'check-private-'))); });
afterEach(() => { rmSync(cwd, { recursive: true, force: true }); });

const put = (rel: string, body: string) => {
  mkdirSync(dirname(join(cwd, rel)), { recursive: true });
  writeFileSync(join(cwd, rel), body);
};
const git = (...args: string[]) => {
  const r = spawnSync('git', ['-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', '-c', 'init.defaultBranch=main', ...args], { cwd, encoding: 'utf8', env: gitEnv });
  expect(r.status, r.stderr).toBe(0);
  return r.stdout.trim();
};
const run = (...args: string[]) => spawnSync('node', [script, ...args], { cwd, encoding: 'utf8', env: gitEnv });
const list = (body: string) => put('.private/denylist.txt', body);
/** A repository with .private ignored, one clean file, one commit. */
const repo = () => {
  git('init', '-q');
  put('.gitignore', '.private/\ndist/\n');
  put('readme.md', 'nothing to see\n');
  git('add', '.');
  git('commit', '-q', '-m', 'init');
};

describe('absent or unusable list', () => {
  test('absent list: exit 0 with an unmistakable SKIPPED line', () => {
    repo();
    const r = run();
    expect(r.status).toBe(0);
    expect(r.stdout.trim()).toBe('private-name check SKIPPED: no list at .private/denylist.txt — nothing was checked');
  });
  test('a list with no entries fails and says the list is empty', () => {
    repo();
    list('# only a comment\n\n   \n');
    const r = run();
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/list is empty/);
  });
  test('an inline comment fails, naming the line number only', () => {
    repo();
    list('# header\nAcme Widgets # the client\nZed Works\nBramble #note\n');
    const r = run();
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/line 2\b/);
    expect(r.stderr).toMatch(/line 4\b/);
    expect(r.stderr).not.toMatch(/line 3\b/);
    expect((r.stdout + r.stderr).toLowerCase()).not.toMatch(/acme|client|bramble|note/);
  });
  test('outside a git work tree with no --file there is nothing to scan', () => {
    list('Acme Widgets\n');
    const r = run();
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/nothing to scan/);
  });
  test('a failing git command stops the check with the git error', () => {
    repo();
    list('Acme Widgets\n');
    writeFileSync(join(cwd, '.git/index'), 'not an index');
    const r = run();
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/git ls-files .*failed/);
    expect(r.stderr).toMatch(/index/);
  });
});

describe('.private guards', () => {
  test('a tracked .private fails', () => {
    repo();
    list('Acme Widgets\n');
    git('add', '-f', '.private/denylist.txt');
    git('commit', '-q', '-m', 'oops');
    const r = run();
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/\.private is tracked by git/);
  });
  test('a staged .private fails, even with no list present', () => {
    repo();
    put('.private/drafts/x.md', 'draft\n');
    git('add', '-f', '.private/drafts/x.md');
    const r = run();
    expect(r.status).toBe(1);
    expect(r.stdout).toMatch(/\.private has staged changes/);
  });
});

describe('what is scanned', () => {
  test('a clean repository passes with one summary line of counts', () => {
    repo();
    list('Acme Widgets\nZed Works\n');
    put('dist/index.html', '<p>fine</p>\n');
    put('logo.png', 'x');
    git('add', 'logo.png');
    git('commit', '-q', '-m', 'logo');
    const r = run();
    expect(r.status, r.stdout + r.stderr).toBe(0);
    expect(r.stdout.trim().split('\n')).toHaveLength(1);
    expect(r.stdout.trim()).toMatch(/^private-name check passed: 2 entries, 2 tracked files, 2 commits, 1 built files, 1 binary files skipped \(logo\.png\)$/);
  });
  test('a commit message is scanned and reported by commit, without the term', () => {
    repo();
    list('Acme Widgets\n');
    git('commit', '-q', '--allow-empty', '-m', 'work for acme widgets');
    const sha = git('rev-parse', '--short', 'HEAD');
    const r = run();
    expect(r.status).toBe(1);
    expect(r.stdout).toContain(`${sha}`);
    expect(r.stdout).toMatch(/message/);
    expect(r.stdout.toLowerCase()).not.toContain('acme');
  });
  test('the dist/ build output is scanned', () => {
    repo();
    list('Acme Widgets\n');
    put('dist/cases/x/index.html', '<p>for <em>Acme</em> Widgets</p>\n');
    const r = run();
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('dist/cases/x/index.html');
    expect(r.stdout.toLowerCase()).not.toContain('acme');
  });
  test('a tracked file is scanned and reported by location', () => {
    repo();
    list('Acme Widgets\n');
    put('notes.md', 'one\nfor Acme\nWidgets\n');
    git('add', 'notes.md');
    const r = run();
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('notes.md:2:5  private name');
    expect(r.stdout).toMatch(/FAILED/);
  });
});

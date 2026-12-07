import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { approve } from '../../scripts/approve.mjs';
import { parseDenylist } from '../../scripts/lib/private-names.mjs';

const denylist = parseDenylist('Acme Widgets\n');
let cwd: string;
const put = (rel: string, body: string) => {
  mkdirSync(dirname(join(cwd, rel)), { recursive: true });
  writeFileSync(join(cwd, rel), body);
};
beforeEach(() => { cwd = mkdtempSync(join(tmpdir(), 'approve-')); });
afterEach(() => { rmSync(cwd, { recursive: true, force: true }); });

test('moves an approved draft into the content folder', () => {
  put('.private/drafts/cases/alpha.md', 'hello\n');
  const r = approve('cases/alpha.md', { cwd, denylist, stage: false });
  expect(r).toEqual({ from: '.private/drafts/cases/alpha.md', to: 'src/content/cases/alpha.md' });
  expect(existsSync(join(cwd, '.private/drafts/cases/alpha.md'))).toBe(false);
  expect(readFileSync(join(cwd, 'src/content/cases/alpha.md'), 'utf8')).toBe('hello\n');
});
test('refuses when the destination exists', () => {
  put('.private/drafts/cases/alpha.md', 'new');
  put('src/content/cases/alpha.md', 'old');
  expect(() => approve('cases/alpha.md', { cwd, denylist, stage: false })).toThrow(/already approved/);
  expect(existsSync(join(cwd, '.private/drafts/cases/alpha.md'))).toBe(true);
});
test('refuses a private name, leaves the draft, and does not echo the term', () => {
  put('.private/drafts/cases/alpha.md', 'ok\nbuilt for ACME WIDGETS\n');
  let message = '';
  try { approve('cases/alpha.md', { cwd, denylist, stage: false }); } catch (e) { message = (e as Error).message; }
  expect(message).toMatch(/private name/);
  expect(message).toMatch(/2/);
  expect(message.toLowerCase()).not.toContain('acme');
  expect(existsSync(join(cwd, '.private/drafts/cases/alpha.md'))).toBe(true);
  expect(existsSync(join(cwd, 'src/content/cases/alpha.md'))).toBe(false);
});
test('refuses a path outside the drafts folder', () => {
  put('x.md', 'x');
  expect(() => approve('../x.md', { cwd, denylist, stage: false })).toThrow(/outside the drafts folder/);
  expect(existsSync(join(cwd, 'x.md'))).toBe(true);
});
test('refuses a missing draft', () => {
  expect(() => approve('cases/none.md', { cwd, denylist, stage: false })).toThrow(/not found/);
});
test('refuses a draft that still has a draft marker and names the line', () => {
  put('.private/drafts/home/hero.md', 'text\n  > DRAFT — to be rewritten by the author.\n');
  expect(() => approve('home/hero.md', { cwd, denylist, stage: false })).toThrow(/draft marker.*line 2/);
  expect(existsSync(join(cwd, '.private/drafts/home/hero.md'))).toBe(true);
});
test('refuses without a list, or with an empty one, and leaves the draft', () => {
  put('.private/drafts/cases/a.md', 'hello\n');
  expect(() => approve('cases/a.md', { cwd, denylist: null, stage: false })).toThrow(/private-name list/);
  expect(() => approve('cases/a.md', { cwd, denylist: [], stage: false })).toThrow(/private-name list/);
  expect(existsSync(join(cwd, '.private/drafts/cases/a.md'))).toBe(true);
});
test.each([
  '> DRAFT',
  '>DRAFT',
  '> draft — to be rewritten',
  '> Draft: rewrite this',
  '> **Draft**',
  '>__DRAFT__ please',
  '> *draft*',
  '> > DRAFT',
  '   >  DRAFT',
])('refuses a draft marker written as %j', (marker) => {
  put('.private/drafts/home/hero.md', `text\n${marker}\n`);
  expect(() => approve('home/hero.md', { cwd, denylist, stage: false })).toThrow(/draft marker.*line 2/);
});
test.each(['> Drafting the plan took a week.', 'DRAFT at the start of a plain line', '> The DRAFT was rewritten.'])(
  'accepts text that is not a marker: %j',
  (line) => {
    put('.private/drafts/home/hero.md', `${line}\n`);
    expect(approve('home/hero.md', { cwd, denylist, stage: false }).to).toBe('src/content/home/hero.md');
  },
);

describe('the approve command', () => {
  const script = resolve('scripts/approve.mjs');
  const run = (...args: string[]) => spawnSync('node', [script, ...args], { cwd, encoding: 'utf8' });
  test('refuses when the list is absent', () => {
    put('.private/drafts/cases/a.md', 'hello\n');
    const r = run('cases/a.md');
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/no private-name list at \.private\/denylist\.txt/);
    expect(existsSync(join(cwd, '.private/drafts/cases/a.md'))).toBe(true);
  });
  test('refuses when the list is empty or has an inline comment', () => {
    put('.private/drafts/cases/a.md', 'hello\n');
    put('.private/denylist.txt', '# nothing yet\n');
    expect(run('cases/a.md').stderr).toMatch(/list is empty/);
    put('.private/denylist.txt', 'Acme Widgets # who\n');
    const r = run('cases/a.md');
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/line 1 /);
    expect(r.stderr.toLowerCase()).not.toContain('acme');
    expect(existsSync(join(cwd, '.private/drafts/cases/a.md'))).toBe(true);
  });
});
test('approves the Cases framing file like the other home files', () => {
  put('.private/drafts/home/cases.md', '---\nintro: x\n---\n');
  expect(approve('home/cases.md', { cwd, denylist, stage: false }).to).toBe('src/content/home/cases.md');
});

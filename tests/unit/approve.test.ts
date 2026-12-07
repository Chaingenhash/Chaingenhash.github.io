import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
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
test('with no list the private-name check is skipped but the marker check still runs', () => {
  put('.private/drafts/cases/a.md', 'Acme Widgets\n');
  put('.private/drafts/cases/b.md', '> DRAFT\n');
  expect(approve('cases/a.md', { cwd, denylist: null, stage: false }).to).toBe('src/content/cases/a.md');
  expect(() => approve('cases/b.md', { cwd, denylist: null, stage: false })).toThrow(/draft marker/);
});

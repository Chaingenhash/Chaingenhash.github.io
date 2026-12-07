import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, expect, test } from 'vitest';
import { findPrivateNames, parseDenylist } from '../../scripts/lib/private-names.mjs';

const list = parseDenylist('# comment\n\nAcme Widgets\n=ZED\nSociété Générique\nA.B+C\n');
test('parses entries and flags', () => expect(list).toEqual([
  { term: 'Acme Widgets', exact: false }, { term: 'ZED', exact: true },
  { term: 'Société Générique', exact: false }, { term: 'A.B+C', exact: false }]));
test('plain entries match case-insensitively as whole words', () => {
  expect(findPrivateNames('Built for acme widgets.', list).map(h => h.term)).toEqual(['Acme Widgets']);
  expect(findPrivateNames('acme widgetsmith', list)).toEqual([]);
});
test('exact entries need the same case and a word boundary', () => {
  expect(findPrivateNames('Zed is fine; zedonk; prized', list)).toEqual([]);
  expect(findPrivateNames('ZED shipped', list).map(h => h.term)).toEqual(['ZED']);
});
test('accents and regex characters are literal', () => {
  expect(findPrivateNames('SOCIÉTÉ GÉNÉRIQUE', list).length).toBe(1);
  expect(findPrivateNames('AxB+C', list)).toEqual([]);
  expect(findPrivateNames('uses A.B+C daily', list).length).toBe(1);
});
test('reports line and column', () =>
  expect(findPrivateNames('first\n  acme widgets', list)[0]).toMatchObject({ line: 2, column: 3 }));

test('trims entries and ignores empty ones, a bare = and indented comments are not entries', () => {
  expect(parseDenylist('  Foo Bar  \n=\n   \n= \n#x\n  =Qux  \r\n')).toEqual([
    { term: 'Foo Bar', exact: false }, { term: 'Qux', exact: true }]);
});
test('reports every occurrence in document order', () => {
  const hits = findPrivateNames('ZED and acme widgets\nZED', list);
  expect(hits.map(h => [h.term, h.line, h.column])).toEqual([
    ['ZED', 1, 1], ['Acme Widgets', 1, 9], ['ZED', 2, 1]]);
});
test('digits and letters count as word characters, punctuation does not', () => {
  expect(findPrivateNames('ZED2 2ZED ÉZED', list)).toEqual([]);
  expect(findPrivateNames('(ZED), "acme widgets"-x', list).length).toBe(2);
});
test('an empty list finds nothing', () => expect(findPrivateNames('anything', [])).toEqual([]));

const script = resolve('scripts/check-private.mjs');
let cwd: string;
beforeEach(() => { cwd = mkdtempSync(join(tmpdir(), 'check-private-')); });
afterEach(() => { rmSync(cwd, { recursive: true, force: true }); });
const run = (...args: string[]) => spawnSync('node', [script, ...args], { cwd, encoding: 'utf8' });

test('skips with exit 0 when the list is absent', () => {
  const r = run();
  expect(r.status).toBe(0);
  expect(r.stdout.trim()).toBe('private-name check SKIPPED: no list at .private/denylist.txt — nothing was checked');
});
test('--file scans only the given files and reports path:line:column, never the term', () => {
  mkdirSync(join(cwd, '.private'));
  writeFileSync(join(cwd, '.private/denylist.txt'), 'Acme Widgets\n');
  writeFileSync(join(cwd, 'clean.md'), 'nothing\n');
  writeFileSync(join(cwd, 'dirty.md'), 'x\n  ACME WIDGETS\n');
  expect(run('--file', 'clean.md').stdout.trim()).toBe('private-name check passed: 1 entries, 1 files, 0 binary files skipped');
  const r = run('--file', 'clean.md', 'dirty.md');
  expect(r.status).toBe(1);
  expect(r.stdout.trim().split('\n')[0]).toBe('dirty.md:2:3  private name');
});
test('--file reports a path hit at 0:0, errors on a missing file and on no files', () => {
  mkdirSync(join(cwd, '.private'));
  writeFileSync(join(cwd, '.private/denylist.txt'), 'Acme Widgets\n');
  writeFileSync(join(cwd, 'acme widgets.md'), 'ok\n');
  expect(run('--file', 'acme widgets.md').stdout.trim().split('\n')[0]).toBe('acme widgets.md:0:0  private name in the path');
  expect(run('--file', 'nope.md').status).toBe(2);
  expect(run('--file').status).toBe(2);
  expect(run('--bogus').status).toBe(2);
});

test('hyphens, slashes and every regex syntax character are literal', () => {
  const odd = parseDenylist('Acme-Widgets\nZed/Works\nQ(uux)[1]{2}^$|*?\\\\x\n');
  expect(odd.map(e => e.term)).toEqual(['Acme-Widgets', 'Zed/Works', 'Q(uux)[1]{2}^$|*?\\\\x']);
  for (const { term } of odd) {
    expect(findPrivateNames(`see ${term}.`, odd).map(h => h.term)).toEqual([term]);
  }
  expect(findPrivateNames('Acme Widgets AcmeWidgets Acme--Widgets', odd)).toEqual([]);
  expect(findPrivateNames('Zed|Works Zed Works', odd)).toEqual([]);
  expect(findPrivateNames('Quux1 Q(uux)[1]{2}^$|*? and more', odd)).toEqual([]);
  expect(findPrivateNames('xAcme-Widgets Acme-Widgetsy', odd)).toEqual([]);
});

import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { findPrivateNames, htmlTextView, parseDenylist } from '../../scripts/lib/private-names.mjs';

// Invented names only.
const list = parseDenylist('Acme Widgets\n=ZED Labs\nBramble & Quill\nO\'Malley Tools\nSociété Générique\n');
const terms = (text: string) => findPrivateNames(text, list).map((h) => h.term);

describe('multi-word entries match however the words are separated', () => {
  test('same line', () => expect(terms('built for Acme Widgets.')).toEqual(['Acme Widgets']));
  test('line break', () => expect(terms('built for Acme\nWidgets.')).toEqual(['Acme Widgets']));
  test('CRLF line break', () => expect(terms('built for Acme\r\nWidgets.')).toEqual(['Acme Widgets']));
  test('blockquote continuation', () => expect(terms('> built for Acme\n> Widgets.')).toEqual(['Acme Widgets']));
  test('two spaces', () => expect(terms('built for Acme  Widgets.')).toEqual(['Acme Widgets']));
  test('no-break space', () => expect(terms('built for Acme Widgets.')).toEqual(['Acme Widgets']));
  test('emphasis around one word', () => {
    expect(terms('built for Acme **Widgets**.')).toEqual(['Acme Widgets']);
    expect(terms('built for _Acme_ Widgets.')).toEqual(['Acme Widgets']);
    expect(terms('built for `Acme` ~~Widgets~~.')).toEqual(['Acme Widgets']);
  });
  test('the exact-case prefix still applies to the words', () => {
    expect(terms('ZED\nLabs')).toEqual(['ZED Labs']);
    expect(terms('Zed\nLabs')).toEqual([]);
  });
  test('whole-word boundaries hold for the first and last word', () => {
    expect(terms('xAcme Widgets')).toEqual([]);
    expect(terms('Acme Widgetsmith')).toEqual([]);
  });
  test('near miss: another word between the two does not match', () => {
    expect(terms('Acme blue Widgets')).toEqual([]);
    expect(terms('Acme\n> and Widgets')).toEqual([]);
  });
  test('line and column point at the first word', () =>
    expect(findPrivateNames('x\n  Acme\nWidgets', list)[0]).toMatchObject({ line: 2, column: 3 }));
});

describe('Unicode normalisation', () => {
  test('NFD text matches an NFC entry', () => {
    const nfd = 'Société Générique'.normalize('NFD');
    expect(nfd).not.toBe('Société Générique');
    expect(terms(`for ${nfd}.`)).toEqual(['Société Générique']);
  });
  test('an NFD entry matches NFC text', () => {
    const nfdList = parseDenylist('Société Générique'.normalize('NFD'));
    expect(findPrivateNames('for Société Générique.', nfdList).length).toBe(1);
  });
});

describe('HTML text view', () => {
  test('replaces tags with a space and decodes character references', () => {
    expect(htmlTextView('<p><strong>Acme</strong> Widgets</p>')).toBe('  Acme  Widgets ');
    expect(htmlTextView('O&#39;Malley &#x26; B&amp;Q &lt;&gt;&quot;&apos;&nbsp;')).toBe('O\'Malley & B&Q <>"\' ');
    expect(htmlTextView('&amp;lt;')).toBe('&lt;');
  });
  test('a tagged or entity-encoded name is found in the text view', () => {
    expect(terms(htmlTextView('<strong>Acme</strong> Widgets'))).toEqual(['Acme Widgets']);
    expect(terms(htmlTextView('<p>O&#39;Malley Tools</p>'))).toEqual(["O'Malley Tools"]);
    expect(terms(htmlTextView('<p>Bramble &amp; Quill</p>'))).toEqual(['Bramble & Quill']);
  });
});

describe('check-private on .html files', () => {
  const script = resolve('scripts/check-private.mjs');
  let cwd: string;
  beforeEach(() => {
    cwd = mkdtempSync(join(tmpdir(), 'check-private-html-'));
    mkdirSync(join(cwd, '.private'));
    writeFileSync(join(cwd, '.private/denylist.txt'), 'Acme Widgets\nBramble & Quill\n');
  });
  afterEach(() => { rmSync(cwd, { recursive: true, force: true }); });
  const run = (...args: string[]) => spawnSync('node', [script, ...args], { cwd, encoding: 'utf8' });

  test('a name split by a tag is reported against the file as rendered text, without the term', () => {
    writeFileSync(join(cwd, 'page.html'), '<p><strong>Acme</strong> Widgets</p>\n');
    const r = run('--file', 'page.html');
    expect(r.status).toBe(1);
    expect(r.stdout).toContain('page.html');
    expect(r.stdout).toContain('rendered text');
    expect(r.stdout.toLowerCase()).not.toContain('acme');
  });
  test('an entity inside a name is reported', () => {
    writeFileSync(join(cwd, 'page.html'), '<p>Bramble &amp; Quill</p>\n');
    expect(run('--file', 'page.html').status).toBe(1);
  });
  test('a raw hit in .html is reported once, with its line', () => {
    writeFileSync(join(cwd, 'page.html'), '<p>x</p>\n<p>Acme Widgets</p>\n');
    const r = run('--file', 'page.html');
    expect(r.status).toBe(1);
    const lines = r.stdout.trim().split('\n').filter((l) => l.startsWith('page.html'));
    expect(lines).toEqual(['page.html:2:4  private name']);
  });
});

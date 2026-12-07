// Pure matching of a private list of names against text. No file-system or git access here.

/** @typedef {{ term: string, exact: boolean }} DenyEntry */
/** @typedef {{ term: string, line: number, column: number }} Hit */

/**
 * Parses the list: one entry per line; blank lines and lines starting with # are ignored;
 * a leading = makes the entry case-sensitive. Entries that are empty once trimmed are ignored.
 * @param {string} source
 * @returns {DenyEntry[]}
 */
export function parseDenylist(source) {
  /** @type {DenyEntry[]} */
  const entries = [];
  for (const raw of source.split(/\r?\n/)) {
    const line = raw.trim();
    if (line === '' || line.startsWith('#')) continue;
    const exact = line.startsWith('=');
    const term = (exact ? line.slice(1) : line).trim();
    if (term !== '') entries.push({ term, exact });
  }
  return entries;
}

/**
 * Problems that would make the list silently weaker than it looks: no entries at all, or a
 * line that seems to carry an inline comment (which would become part of the entry).
 * Problems name line numbers only, never the line's text.
 * @param {string} source
 * @returns {string[]}
 */
export function denylistProblems(source) {
  /** @type {string[]} */
  const problems = [];
  source.split(/\r?\n/).forEach((raw, i) => {
    const line = raw.trim();
    if (line !== '' && !line.startsWith('#') && /\s#/.test(line)) {
      problems.push(`line ${i + 1} looks like it has an inline comment: comments must be on their own line`);
    }
  });
  if (parseDenylist(source).length === 0) problems.push('the list is empty: it has no entries');
  return problems;
}

/** @param {string} s */
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Between two words of an entry: any run of whitespace (line breaks and no-break spaces included)
// mixed with Markdown noise that can sit between rendered words: blockquote `>`, emphasis, code ticks.
const GAP = '[>*_~`]*\\s[\\s>*_~`]*';

/**
 * Finds every whole-word, literal occurrence of each entry, in document order.
 * Whole word: not preceded or followed by a Unicode letter or digit.
 * Text and entries are compared in NFC; the words of a multi-word entry may be separated by
 * any whitespace and Markdown noise (see GAP).
 * @param {string} text
 * @param {DenyEntry[]} entries
 * @returns {Hit[]}
 */
export function findPrivateNames(text, entries) {
  const normal = text.normalize('NFC');
  /** @type {(Hit & { index: number })[]} */
  const found = [];
  for (const { term, exact } of entries) {
    const words = term.normalize('NFC').split(/\s+/).filter(Boolean).map(escapeRegExp);
    if (words.length === 0) continue;
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${words.join(GAP)}(?![\\p{L}\\p{N}])`, exact ? 'gu' : 'giu');
    for (const m of normal.matchAll(pattern)) {
      const before = normal.slice(0, m.index);
      const line = before.split('\n').length;
      const column = m.index - (before.lastIndexOf('\n') + 1) + 1;
      found.push({ term, line, column, index: m.index });
    }
  }
  found.sort((a, b) => a.index - b.index);
  return found.map(({ term, line, column }) => ({ term, line, column }));
}

/** @type {Record<string, string>} */
const NAMED_REFS = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0' };

/**
 * A text view of an HTML document: every tag replaced by a space, character references decoded
 * (decimal, hex and the common named ones) in a single pass, so `&amp;lt;` becomes `&lt;`.
 * @param {string} html
 * @returns {string}
 */
export function htmlTextView(html) {
  return html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([a-zA-Z]+));/g, (ref, dec, hex, name) => {
      if (dec !== undefined || hex !== undefined) {
        const code = dec !== undefined ? Number(dec) : parseInt(hex, 16);
        return code <= 0x10ffff ? String.fromCodePoint(code) : ref;
      }
      return NAMED_REFS[name.toLowerCase()] ?? ref;
    });
}

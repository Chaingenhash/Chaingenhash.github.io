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

/** @param {string} s */
const escapeRegExp = (s) => s.replace(/[.*+?^${}()|[\]\\\/-]/g, '\\$&');

/**
 * Finds every whole-word, literal occurrence of each entry, in document order.
 * Whole word: not preceded or followed by a Unicode letter or digit.
 * @param {string} text
 * @param {DenyEntry[]} entries
 * @returns {Hit[]}
 */
export function findPrivateNames(text, entries) {
  /** @type {(Hit & { index: number })[]} */
  const found = [];
  for (const { term, exact } of entries) {
    const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRegExp(term)}(?![\\p{L}\\p{N}])`, exact ? 'gu' : 'giu');
    for (const m of text.matchAll(pattern)) {
      const before = text.slice(0, m.index);
      const line = before.split('\n').length;
      const column = m.index - (before.lastIndexOf('\n') + 1) + 1;
      found.push({ term, line, column, index: m.index });
    }
  }
  found.sort((a, b) => a.index - b.index);
  return found.map(({ term, line, column }) => ({ term, line, column }));
}

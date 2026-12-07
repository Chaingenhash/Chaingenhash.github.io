import { expect, test } from 'vitest';
import { CASE_HEADINGS, validateCaseHeadings } from '../../src/lib/case-body';

const ok = CASE_HEADINGS.map((text) => ({ depth: 2, text }));
test('accepts the four headings in order', () => expect(validateCaseHeadings(ok)).toEqual([]));
test('deeper headings are free', () =>
  expect(validateCaseHeadings([ok[0], { depth: 3, text: 'Detail' }, ...ok.slice(1), { depth: 4, text: 'More' }])).toEqual([]));
test('rejects a renamed, reordered or extra H2', () => {
  expect(validateCaseHeadings(ok.map((h) => (h.text === 'Calls I made' ? { ...h, text: 'Decisions' } : h)))).not.toEqual([]);
  expect(validateCaseHeadings([...ok].reverse())).not.toEqual([]);
  expect(validateCaseHeadings([...ok, { depth: 2, text: 'Extra' }])).not.toEqual([]);
  expect(validateCaseHeadings([])).not.toEqual([]);
});
test('rejects any H1, naming it', () => {
  const problems = validateCaseHeadings([{ depth: 1, text: 'Stray' }, ...ok]);
  expect(problems.join(' ')).toMatch(/H1.*Stray/);
});

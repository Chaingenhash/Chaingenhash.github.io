import { expect, test } from 'vitest';
import { CASE_HEADINGS, validateCaseBody } from '../../src/lib/case-body';

const ok = CASE_HEADINGS.map(h => `## ${h}\n\ntext`).join('\n\n');
test('accepts the four headings in order', () => expect(validateCaseBody(ok)).toEqual([]));
test('rejects a renamed, reordered or extra H2', () => {
  expect(validateCaseBody(ok.replace('## Calls I made', '## Decisions'))).not.toEqual([]);
  expect(validateCaseBody(CASE_HEADINGS.slice().reverse().map(h => `## ${h}\n\nx`).join('\n\n'))).not.toEqual([]);
  expect(validateCaseBody(ok + '\n\n## Extra\n\nx')).not.toEqual([]);
});
test('ignores "## " inside a fenced code block', () =>
  expect(validateCaseBody(ok + '\n\n```md\n## not a heading\n```')).toEqual([]));

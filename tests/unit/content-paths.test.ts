import { expect, test } from 'vitest';
import { contentPatterns, findDuplicateSlugs, resolveRoots } from '../../src/lib/content-paths';

test('drafts are read only in preview', () => {
  expect(contentPatterns('cases', { root: 'src/content', draftsRoot: null })).toEqual(['src/content/cases/*.md']);
  expect(contentPatterns('cases', { root: 'src/content', draftsRoot: '.private/drafts' }))
    .toEqual(['src/content/cases/*.md', '.private/drafts/cases/*.md']);
});
test('environment resolution', () => {
  expect(resolveRoots({})).toEqual({ root: 'src/content', draftsRoot: null });
  expect(resolveRoots({ PREVIEW_DRAFTS: '1' }).draftsRoot).toBe('.private/drafts');
  expect(resolveRoots({ PREVIEW_DRAFTS: 'true' }).draftsRoot).toBeNull();
  expect(resolveRoots({ CONTENT_ROOT: 'tests/fixtures/content-one' }).root).toBe('tests/fixtures/content-one');
});
test('a slug both approved and still a draft is reported', () => {
  expect(findDuplicateSlugs(['src/content/cases/alpha.md', '.private/drafts/cases/alpha.md', 'src/content/cases/beta.md']))
    .toEqual([{ slug: 'alpha', paths: ['src/content/cases/alpha.md', '.private/drafts/cases/alpha.md'] }]);
});
test('the Cases framing sentence is read from home/cases.md, and from drafts in preview', () => {
  expect(contentPatterns('casesIntro', { root: 'src/content', draftsRoot: '.private/drafts' }))
    .toEqual(['src/content/home/cases.md', '.private/drafts/home/cases.md']);
});

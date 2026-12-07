import { expect, test } from 'vitest';
import { arrangeCases, assertLaunchable, homeSections } from '../../src/lib/publication';

const e = (id: string, order: number) => ({ id, data: { order } });
test('numbers follow published order with no gaps; first is featured', () => {
  expect(arrangeCases([e('delta', 4), e('beta', 2)]).map(c => [c.slug, c.number, c.featured]))
    .toEqual([['beta', '01', true], ['delta', '02', false]]);
});
test('no cases: no section and no nav link', () => {
  const s = homeSections({ hasHero: true, careerCount: 2, caseSlugs: [], hasProcess: true });
  expect(s.cases).toBe(false);
  expect(s.nav.map(n => n.label)).toEqual(['Career', 'Process', 'Stack', 'Contact']);
});
test('process hidden until approved; katazuke pointer only while that case is published', () => {
  const s = homeSections({ hasHero: true, careerCount: 1, caseSlugs: ['alpha'], hasProcess: false });
  expect([s.process, s.katazukePointer]).toEqual([false, false]);
  expect(s.nav.map(n => n.label)).toEqual(['Cases', 'Career', 'Stack', 'Contact']);
  expect(homeSections({ hasHero: true, careerCount: 1, caseSlugs: ['katazuke'], hasProcess: true }).katazukePointer).toBe(true);
});
test('launch guard names what is missing', () => {
  expect(() => assertLaunchable({ hasHero: false, careerCount: 1 }))
    .toThrow('Cannot build: hero content is missing (expected src/content/home/hero.md).');
  expect(() => assertLaunchable({ hasHero: true, careerCount: 0 }))
    .toThrow('Cannot build: career content is missing (expected at least one file in src/content/career/).');
});

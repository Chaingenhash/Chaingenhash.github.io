import { expect, test } from 'vitest';
import { contactLinks } from '../../src/lib/contact';
import { site } from '../../src/data/site';

test('links come in order GitHub, LinkedIn, Email, with a mailto: email', () => {
  expect(contactLinks({ hasResume: false })).toEqual([
    { label: 'GitHub', href: site.links.github },
    { label: 'LinkedIn', href: site.links.linkedin },
    { label: 'Email', href: 'mailto:guilherme.arsenio@proton.me' },
  ]);
});
test('the résumé link is last, and only when the résumé exists', () => {
  const withResume = contactLinks({ hasResume: true });
  expect(withResume.map((l) => l.label)).toEqual(['GitHub', 'LinkedIn', 'Email', 'Résumé (PDF)']);
  expect(withResume.at(-1)).toEqual({ label: 'Résumé (PDF)', href: '/resume.pdf' });
  expect(contactLinks({ hasResume: false }).some((l) => l.href === '/resume.pdf')).toBe(false);
});

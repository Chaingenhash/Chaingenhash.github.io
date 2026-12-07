import { site } from '../data/site';

export interface ContactLink {
  label: string;
  href: string;
}

export function contactLinks(opts: { hasResume: boolean }): ContactLink[] {
  const links: ContactLink[] = [
    { label: 'GitHub', href: site.links.github },
    { label: 'LinkedIn', href: site.links.linkedin },
    { label: 'Email', href: `mailto:${site.links.email}` },
  ];
  if (opts.hasResume) links.push({ label: 'Résumé (PDF)', href: '/resume.pdf' });
  return links;
}

import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

export const projectRoot = join(import.meta.dirname, '..', '..');
export const port = 4399;
export const baseURL = `http://127.0.0.1:${port}`;

/** The directory under test: SITE_DIR if set (for example `dist`), else the content-all fixture build. */
export const siteDir = process.env.SITE_DIR
  ? resolve(projectRoot, process.env.SITE_DIR)
  : join(projectRoot, '.tmp', 'dist-content-all');

/**
 * Without SITE_DIR: creates the fixture directory if it is missing, so the server can start before
 * the fixture build finishes. With SITE_DIR: the build must already be there; it is never created.
 */
export function ensureSiteDir(env: Record<string, string | undefined> = process.env): void {
  if (env.SITE_DIR) {
    const dir = resolve(projectRoot, env.SITE_DIR);
    if (!existsSync(join(dir, 'index.html'))) {
      throw new Error(
        `SITE_DIR=${env.SITE_DIR}: no built site at ${dir} (index.html is missing). Build it first: pnpm build (writes dist/).`,
      );
    }
    return;
  }
  if (!existsSync(siteDir)) mkdirSync(siteDir, { recursive: true });
}

export interface SitePages {
  home: string;
  cases: string[];
  notFound: string;
  /** Every discovered page, as a URL path. */
  all: string[];
}

/** Discovers pages from the served directory, so nothing depends on a particular fixture's slugs. */
export function discoverPages(): SitePages {
  const casesDir = join(siteDir, 'cases');
  const slugs = existsSync(casesDir)
    ? readdirSync(casesDir, { withFileTypes: true })
        .filter((e) => e.isDirectory() && existsSync(join(casesDir, e.name, 'index.html')))
        .map((e) => e.name)
        .sort()
    : [];
  const cases = slugs.map((slug) => `/cases/${slug}/`);
  const pages: SitePages = { home: '/', cases, notFound: '/404.html', all: ['/', ...cases] };
  if (existsSync(join(siteDir, '404.html'))) pages.all.push(pages.notFound);
  return pages;
}

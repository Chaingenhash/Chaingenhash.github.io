export type CollectionName = 'cases' | 'career' | 'hero' | 'process' | 'casesIntro';

export const COLLECTION_GLOBS: Record<CollectionName, string> = {
  cases: 'cases/*.md',
  career: 'career/*.md',
  hero: 'home/hero.md',
  process: 'home/process.md',
  casesIntro: 'home/cases.md',
};

export interface Roots {
  root: string;
  draftsRoot: string | null;
}

export function resolveRoots(env: Record<string, string | undefined>): Roots {
  return {
    root: env.CONTENT_ROOT || 'src/content',
    draftsRoot: env.PREVIEW_DRAFTS === '1' ? '.private/drafts' : null,
  };
}

export function contentPatterns(name: CollectionName, roots: Roots): string[] {
  const glob = COLLECTION_GLOBS[name];
  const patterns = [`${roots.root}/${glob}`];
  if (roots.draftsRoot !== null) patterns.push(`${roots.draftsRoot}/${glob}`);
  return patterns;
}

export function slugOf(path: string): string {
  const file = path.slice(path.lastIndexOf('/') + 1);
  const dot = file.lastIndexOf('.');
  return dot > 0 ? file.slice(0, dot) : file;
}

export function findDuplicateSlugs(paths: string[]): { slug: string; paths: string[] }[] {
  const bySlug = new Map<string, string[]>();
  for (const path of paths) {
    const slug = slugOf(path);
    bySlug.set(slug, [...(bySlug.get(slug) ?? []), path]);
  }
  return [...bySlug].filter(([, list]) => list.length > 1).map(([slug, list]) => ({ slug, paths: list }));
}

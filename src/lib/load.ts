import { getCollection, type CollectionEntry } from 'astro:content';
import { CASE_HEADINGS, validateCaseBody } from './case-body';
import { arrangeCases, assertLaunchable, homeSections, type ArrangedCase, type HomeSections } from './publication';

export interface SiteContent {
  hero: CollectionEntry<'hero'> | null;
  career: CollectionEntry<'career'>[]; // sorted by order
  process: CollectionEntry<'process'> | null;
  casesIntro: string | null;
  cases: ArrangedCase<CollectionEntry<'cases'>['data']>[];
  caseEntries: Map<string, CollectionEntry<'cases'>>;
  sections: HomeSections;
}

/** The only place pages read content. */
export async function loadSite(): Promise<SiteContent> {
  const [heroes, careerEntries, processes, caseList, intros] = await Promise.all([
    getCollection('hero'),
    getCollection('career'),
    getCollection('process'),
    getCollection('cases'),
    getCollection('casesIntro'),
  ]);

  for (const entry of caseList) {
    const errors = validateCaseBody(entry.body ?? '');
    if (errors.length > 0) {
      throw new Error(`${entry.id}: expected H2 headings ${CASE_HEADINGS.join(', ')}; ${errors.join(' ')}`);
    }
  }

  const hero = heroes[0] ?? null;
  const processEntry = processes[0] ?? null;
  const career = [...careerEntries].sort((a, b) => a.data.order - b.data.order);
  const cases = arrangeCases(caseList);

  const state = {
    hasHero: hero !== null,
    careerCount: career.length,
    caseSlugs: cases.map((c) => c.slug),
    hasProcess: processEntry !== null,
  };
  // Keyed on the command (set by integrations/guard-drafts.mjs): any `astro build` needs the required content, whatever NODE_ENV says.
  if (import.meta.env.ASTRO_COMMAND === 'build') assertLaunchable(state);

  return {
    hero,
    career,
    process: processEntry,
    casesIntro: intros[0]?.data.intro ?? null,
    cases,
    caseEntries: new Map(caseList.map((entry) => [entry.id, entry])),
    sections: homeSections(state),
  };
}

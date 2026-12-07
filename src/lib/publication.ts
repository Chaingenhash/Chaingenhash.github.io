export interface ArrangedCase<T> {
  slug: string;
  number: string;
  featured: boolean;
  data: T;
}

export function arrangeCases<T extends { order: number }>(entries: { id: string; data: T }[]): ArrangedCase<T>[] {
  return [...entries]
    .sort((a, b) => a.data.order - b.data.order)
    .map((entry, index) => ({
      slug: entry.id,
      number: String(index + 1).padStart(2, '0'),
      featured: index === 0,
      data: entry.data,
    }));
}

export interface HomeState {
  hasHero: boolean;
  careerCount: number;
  caseSlugs: string[];
  hasProcess: boolean;
}

export interface NavItem {
  label: string;
  href: string;
}

export interface HomeSections {
  cases: boolean;
  process: boolean;
  katazukePointer: boolean;
  nav: NavItem[];
}

export function homeSections(state: HomeState): HomeSections {
  const cases = state.caseSlugs.length > 0;
  const nav: NavItem[] = [];
  if (cases) nav.push({ label: 'Cases', href: '/#cases' });
  nav.push({ label: 'Career', href: '/#career' });
  if (state.hasProcess) nav.push({ label: 'Process', href: '/#process' });
  nav.push({ label: 'Stack', href: '/#stack' }, { label: 'Contact', href: '/#contact' });
  return {
    cases,
    process: state.hasProcess,
    katazukePointer: state.caseSlugs.includes('katazuke'),
    nav,
  };
}

export function assertLaunchable(state: Pick<HomeState, 'hasHero' | 'careerCount'>): void {
  if (!state.hasHero) {
    throw new Error('Cannot build: hero content is missing (expected src/content/home/hero.md).');
  }
  if (state.careerCount < 1) {
    throw new Error('Cannot build: career content is missing (expected at least one file in src/content/career/).');
  }
}

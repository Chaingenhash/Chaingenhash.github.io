# Portfolio Site Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build and launch a static portfolio site whose home page and case pages show what the author decided, checked and owns in work that agents mostly wrote.

**Architecture:** Astro static site. All prose lives in Markdown content collections; pure TypeScript modules decide what is published, how cases are numbered and which sections show, so those rules are unit-tested without a build. Unapproved copy stays in an untracked `.private/` folder and is only ever read by the dev server in preview mode.

**Tech Stack:** Astro 7.4 (static output), TypeScript strict, plain CSS with custom properties, pnpm 11, Node 24, Vitest 5, Playwright 1.65 with `@axe-core/playwright`, `subset-font`, GitHub Actions to GitHub Pages.

**Spec:** `docs/superpowers/specs/2026-12-07-portfolio-design.md`. Read it first. The approved home-page mockup is local only: `.superpowers/brainstorm/2125658-1796649934/content/full-page.html`.

## Global Constraints

- This repository is public. No client name, internal codename or internal work detail may appear in code, fixtures, test names, comments, commit messages or documents. Fixture text is obviously fake.
- Unapproved prose is never committed. Drafts live only under `.private/drafts/`.
- Three colours only: navy `#0D3651`, flare `#EB313F`, silk `#FFF7AE`. Tints come from alpha. A fourth colour anywhere is a bug.
- Flare is never a text colour. Secondary text is silk at no less than 66% alpha on navy, or navy at no less than 74% alpha on silk.
- Type: Shippori Mincho for the name, headings and seal glyphs; IBM Plex Sans for body; IBM Plex Mono, small, upper case, letter-spaced, for labels and chips. All self-hosted.
- No request leaves the site's own origin at runtime.
- Content column max width 1080px. Case-page prose capped at 68ch.
- Works with JavaScript disabled. JavaScript only adds the seal animation, which is off under `prefers-reduced-motion`.
- WCAG 2.1 AA. English.
- The four case labels, exact and in this order: `Problem`, `Calls I made`, `What the first build got wrong`, `What I'd change`.
- Toolchain floors: Node `>=22.23.4` (CI and `mise.toml` use 24), pnpm 11, `astro@^7.4`. No CSS framework.
- Astro 7 specifics: the content config file is `src/content.config.ts`; import `defineCollection` from `astro:content`, `glob` from `astro/loaders`, `z` from `astro/zod` (Zod 4). The compiler rejects unclosed tags. `compressHTML` can drop spaces between inline elements, so write `{' '}` where a space matters.
- Work on branch `feat/site`. Conventional commits. The repo's local git identity is already set: do not change it. Never push; only Task 12 pushes, and only on the author's explicit go.

## Review Focus

1. A long case title or long seal caption at 320px wide: no horizontal scroll, and the seal and its caption never overlap the title. (Task 6)
2. The same slug present both approved and as a draft in preview mode: the dev server stops with an error naming both paths, never silently picks one. (Task 2)
3. Denylist entries that are short acronyms, accented, or contain regex characters: an acronym inside an ordinary word does not match; accented and special-character entries match literally and case-insensitively. (Task 7)
4. A seal glyph the shipped font subset lacks: the schema rejects any glyph outside the fixed list, and a test proves the font covers the list. (Tasks 2 and 5)
5. A case with no repository link and no metric: no empty link, chip or dangling separator is rendered. (Tasks 3 and 4)

---

## File Structure

```
astro.config.mjs            site URL, guardDrafts integration
mise.toml                   node = "24"
integrations/guard-drafts.mjs   refuses builds in preview mode, reports duplicate slugs
src/content.config.ts       four collections and their schemas
src/content/                APPROVED prose only (cases/, career/, home/hero.md, home/process.md)
src/data/site.ts            name, links, section headings, footer seal sentence (labels, not gated)
src/data/stack.ts           stack groups (labels, not gated)
src/data/seal-glyphs.ts     the fixed list of seal glyphs
src/lib/color.ts            contrast maths
src/lib/content-paths.ts    which files each collection reads
src/lib/publication.ts      case numbering, section visibility, launch guard
src/lib/case-body.ts        the four-heading rule
src/lib/seal.ts             deterministic tilt
src/lib/contact.ts          contact link list
src/lib/load.ts             one loader used by every page
src/layouts/Base.astro      html shell, meta, skip link, nav, footer
src/components/             Nav Hero Seal CaseSheet Cases Career Process Stack Contact CaseHeader CasePager
src/pages/                  index.astro, cases/[slug].astro, 404.astro
src/styles/                 tokens.css fonts.css global.css
src/scripts/seal-stamp.ts   the only client script
src/assets/fonts/           shippori-mincho-700-seals.woff2 (generated, committed)
scripts/                    subset-seal-font.mjs check-private.mjs approve.mjs install-hooks.mjs make-og.mjs lib/private-names.mjs
tests/unit/ tests/build/ tests/e2e/ tests/fixtures/content-*/
.github/workflows/          ci.yml deploy.yml
.private/                   untracked: drafts/, denylist.txt
```

Test selectors are part of the contract between tasks: `data-section="hero|cases|career|process|stack|contact"`, `data-case="<slug>"`, `data-featured`, `data-case-number`, `data-question`, `data-repo`, `data-metric`, `data-katazuke-pointer`, `.seal`, `.seal-caption`.

---

### Task 1: Project scaffold, colour tokens and base layout

**Files:**
- Create: `package.json`, `pnpm-lock.yaml`, `mise.toml`, `astro.config.mjs`, `tsconfig.json`, `vitest.config.ts`, `src/styles/tokens.css`, `src/styles/fonts.css`, `src/styles/global.css`, `src/lib/color.ts`, `src/data/site.ts`, `src/layouts/Base.astro`, `src/pages/index.astro`, `README.md`
- Modify: `.gitignore` (add `.tmp/`, `test-results/`, `playwright-report/`)
- Test: `tests/unit/color.test.ts`, `tests/unit/palette-lint.test.ts`

**Interfaces:**
- Produces: `contrastRatio(a: string, b: string): number` and `blend(fg: string, alpha: number, bg: string): string` (hex in, hex out) in `src/lib/color.ts`.
- Produces CSS custom properties in `tokens.css`: `--navy`, `--flare`, `--silk`, `--silk-dim` (silk at 66% alpha), `--navy-dim` (navy at 74% alpha), `--col: 1080px`, `--prose: 68ch`, `--font-display`, `--font-body`, `--font-mono`.
- Produces `Base.astro` with props `{ title: string; description?: string; nav: { label: string; href: string }[] }`, a first-in-DOM skip link "Skip to content" targeting `<main id="main">`, and a footer slot named `footer`.
- Produces `site` in `src/data/site.ts`: `name: 'Guilherme Arsénio'`, `url: 'https://chaingenhash.github.io'`, `description: 'Portfolio of Guilherme Arsénio, software developer in Lisbon.'`, `links: { github: 'https://github.com/Chaingenhash', linkedin: 'https://www.linkedin.com/in/guilherme-arsenio', email: 'guilherme.arsenio@proton.me' }`, `sealNote: 'The seals borrow from goshuin, the stamps collected at Japanese temples: one mark for each finished thing.'`, `sealNoteKatazuke: 'Same idea as katazuke.'`, and `headings` for the four labelled sections taken from the mockup, except the Cases heading, which is `'Problems, and what I decided'`.

- [ ] **Step 1: Create branch `feat/site` and scaffold.** `package.json` scripts: `dev` (`astro dev`), `dev:drafts` (`PREVIEW_DRAFTS=1 astro dev`), `build` (`astro build`), `test` (`vitest run`), `test:e2e` (`playwright test`). `engines.node: ">=22.23.4"`. `astro.config.mjs`: `site: 'https://chaingenhash.github.io'`, static output. `tsconfig.json` extends `astro/tsconfigs/strict`.

- [ ] **Step 2: Write the failing colour tests** in `tests/unit/color.test.ts`:

```ts
const navy = '#0D3651', flare = '#EB313F', silk = '#FFF7AE';
test('body pairs clear AA comfortably', () => {
  expect(contrastRatio(silk, navy)).toBeGreaterThan(11);
});
test('secondary tints stay at or above 4.5:1', () => {
  expect(contrastRatio(blend(silk, 0.66, navy), navy)).toBeGreaterThanOrEqual(4.5);
  expect(contrastRatio(blend(navy, 0.74, silk), silk)).toBeGreaterThanOrEqual(4.5);
});
test('flare is not text-safe on either ground', () => {
  expect(contrastRatio(flare, navy)).toBeLessThan(4.5);
  expect(contrastRatio(flare, silk)).toBeLessThan(4.5);
});
```

- [ ] **Step 3: Write the failing palette lint** in `tests/unit/palette-lint.test.ts`. It reads every `.css` and `.astro` file under `src/` and asserts: (a) hex colour literals appear only in `src/styles/tokens.css`, and there only the three spec values; (b) no `rgb(`, `hsl(` or named-colour declaration outside `tokens.css`; (c) no declaration matching `/(^|[;{\s])color\s*:\s*var\(--flare\)/`; (d) every hex literal in any `public/*.svg` is one of the three spec values.

- [ ] **Step 4: Run `pnpm test`.** Expected: FAIL, modules not found.

- [ ] **Step 5: Implement `color.ts` (WCAG relative luminance), `tokens.css`, `fonts.css`, `global.css`, `Base.astro`, and a placeholder `index.astro` that renders `Base` with an empty `<main>`.** Fonts: add `@fontsource/ibm-plex-sans`, `@fontsource/ibm-plex-mono`, `@fontsource/shippori-mincho`; import only `latin-400.css`, `latin-500.css`, `latin-600.css` (Sans), `latin-400.css`, `latin-500.css` (Mono) and `latin-700.css` (Shippori). `global.css` sets navy ground, silk text, a centred `.col` of `max-width: var(--col)` with inline padding, visible focus outlines in silk, and the `.mono` label style.

- [ ] **Step 6: Run `pnpm test` then `pnpm build`.** Expected: tests PASS; build writes `dist/index.html` containing the skip link.

- [ ] **Step 7: Write `README.md`** (what the site is, the commands above, pointer to the spec and this plan). Commit: `feat: scaffold site with palette tokens and base layout`.

---

### Task 2: Content model and publication rules

**Files:**
- Create: `src/content.config.ts`, `src/lib/content-paths.ts`, `src/lib/publication.ts`, `src/lib/case-body.ts`, `src/lib/seal.ts`, `src/data/seal-glyphs.ts`, `integrations/guard-drafts.mjs`
- Modify: `astro.config.mjs` (register `guardDrafts()`)
- Test: `tests/unit/content-paths.test.ts`, `tests/unit/publication.test.ts`, `tests/unit/case-body.test.ts`, `tests/unit/seal.test.ts`

**Interfaces:**
- Produces, in `src/lib/content-paths.ts`:

```ts
export type CollectionName = 'cases' | 'career' | 'hero' | 'process';
export const COLLECTION_GLOBS: Record<CollectionName, string>;
// { cases: 'cases/*.md', career: 'career/*.md', hero: 'home/hero.md', process: 'home/process.md' }
export function resolveRoots(env: Record<string, string | undefined>): { root: string; draftsRoot: string | null };
export function contentPatterns(name: CollectionName, roots: { root: string; draftsRoot: string | null }): string[];
export function slugOf(path: string): string; // file name without extension
export function findDuplicateSlugs(paths: string[]): { slug: string; paths: string[] }[];
```

- Produces, in `src/lib/publication.ts`:

```ts
export interface ArrangedCase<T> { slug: string; number: string; featured: boolean; data: T }
export function arrangeCases<T extends { order: number }>(entries: { id: string; data: T }[]): ArrangedCase<T>[];
export interface HomeState { hasHero: boolean; careerCount: number; caseSlugs: string[]; hasProcess: boolean }
export interface NavItem { label: string; href: string }
export interface HomeSections { cases: boolean; process: boolean; katazukePointer: boolean; nav: NavItem[] }
export function homeSections(state: HomeState): HomeSections; // hrefs are '/#cases', '/#career', '/#process', '/#stack', '/#contact'
export function assertLaunchable(state: Pick<HomeState, 'hasHero' | 'careerCount'>): void;
```

- Produces `CASE_HEADINGS` (the four labels, `as const`) and `validateCaseBody(markdown: string): string[]` in `src/lib/case-body.ts`; `MAX_SEAL_TILT = 10` and `sealTilt(seed: string): number` in `src/lib/seal.ts`; `SEAL_GLYPHS = ['写', '記', '整', '習', '証'] as const` in `src/data/seal-glyphs.ts`.
- Produces collection schemas (Zod, all objects `.strict()`):
  - `cases`: `order` int 1 to 5; `name` string; `title` string; `seal: { glyph: z.enum(SEAL_GLYPHS), caption: string }`; `stack` string array, at least one; `metric` string, optional; `repo` URL, optional; `short: { problem, calls, wrong, change }`, each a non-empty string.
  - `career`: `employer`, `role`, `start`, `end` strings; `order` int; `mark: 'open' | 'filled'`; `links: { label, href }[]`, optional. Body is a Markdown bullet list.
  - `hero`: `name`, `label` strings; `eras`: exactly two of `{ years, label, mark: 'open' | 'filled' }`. Body is the stance paragraph.
  - `process`: `intro` string; `steps`: exactly four of `{ title, text }`; `mine`: string array, at least one.

- [ ] **Step 1: Write the failing tests.**

```ts
// content-paths.test.ts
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

// publication.test.ts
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

// case-body.test.ts
const ok = CASE_HEADINGS.map(h => `## ${h}\n\ntext`).join('\n\n');
test('accepts the four headings in order', () => expect(validateCaseBody(ok)).toEqual([]));
test('rejects a renamed, reordered or extra H2', () => {
  expect(validateCaseBody(ok.replace('## Calls I made', '## Decisions'))).not.toEqual([]);
  expect(validateCaseBody(CASE_HEADINGS.slice().reverse().map(h => `## ${h}\n\nx`).join('\n\n'))).not.toEqual([]);
  expect(validateCaseBody(ok + '\n\n## Extra\n\nx')).not.toEqual([]);
});
test('ignores "## " inside a fenced code block', () =>
  expect(validateCaseBody(ok + '\n\n```md\n## not a heading\n```')).toEqual([]));

// seal.test.ts
test('tilt is stable, bounded, in half-degree steps and never zero', () => {
  for (const s of ['alpha', 'beta', 'katazuke', 'delta', 'epsilon', 'a', '']) {
    const t = sealTilt(s);
    expect(sealTilt(s)).toBe(t);
    expect(Math.abs(t)).toBeLessThanOrEqual(MAX_SEAL_TILT);
    expect(Number.isInteger(t * 2)).toBe(true);
    expect(t).not.toBe(0);
  }
});
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, modules not found.

- [ ] **Step 3: Implement the four modules and `seal-glyphs.ts`.** `sealTilt` is ported from katazuke so the two agree:

```ts
export function sealTilt(seed: string): number {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) hash = (hash * 31 + seed.charCodeAt(i)) % 100003;
  const steps = MAX_SEAL_TILT * 4 + 1;
  const tilt = (hash % steps) / 2 - MAX_SEAL_TILT;
  return tilt === 0 ? 1.5 : tilt;
}
```

- [ ] **Step 4: Implement `src/content.config.ts`.** Each collection uses `glob({ base: '.', pattern: contentPatterns(name, resolveRoots(process.env)), generateId: ({ entry }) => slugOf(entry) })` with the schemas above.

- [ ] **Step 5: Implement `integrations/guard-drafts.mjs`** exporting `guardDrafts()`, an Astro integration using the `astro:config:setup` hook. When `command === 'build'` and `process.env.PREVIEW_DRAFTS` is set, throw `PREVIEW_DRAFTS is set: refusing to build. Drafts must never reach a production build.` When `command === 'dev'` and preview is on, list the files matched by every collection's patterns and, for each result of `findDuplicateSlugs`, throw `Draft and approved copy both exist for "<slug>": <path>, <path>. Approve or delete the draft.`

- [ ] **Step 6: Run `pnpm test`, then `PREVIEW_DRAFTS=1 pnpm build`.** Expected: tests PASS; the build exits non-zero printing the refusal message. Then run plain `pnpm build` with `src/content/` empty. Expected: exit 0. If `glob()` throws on zero matches, wrap it in a `safeGlob()` in `content.config.ts` that returns an inline empty loader when no file matches, and re-run.

- [ ] **Step 7: Commit** `feat: content model, publication rules and draft guard`.

---

### Task 3: Home page

**Files:**
- Create: `src/lib/load.ts`, `src/lib/contact.ts`, `src/data/stack.ts`, `src/components/{Nav,Hero,Seal,CaseSheet,Cases,Career,Process,Stack,Contact}.astro`, `tests/fixtures/content-{zero,one,all,no-hero,no-career,bad-case}/`, `tests/build/helpers.ts`
- Modify: `src/pages/index.astro`, `src/layouts/Base.astro`, `src/styles/global.css`
- Test: `tests/build/home.test.ts`, `tests/unit/contact.test.ts`

**Interfaces:**
- Consumes: everything Task 2 produces; `site` and `Base.astro` from Task 1.
- Produces `loadSite(): Promise<SiteContent>` in `src/lib/load.ts`, the only place pages read content:

```ts
export interface SiteContent {
  hero: CollectionEntry<'hero'> | null;
  career: CollectionEntry<'career'>[];        // sorted by order
  process: CollectionEntry<'process'> | null;
  cases: ArrangedCase<CollectionEntry<'cases'>['data']>[];
  caseEntries: Map<string, CollectionEntry<'cases'>>;
  sections: HomeSections;
}
```

  It throws `<slug>: expected H2 headings <list>; <errors>` when `validateCaseBody` fails, and calls `assertLaunchable` only when `import.meta.env.PROD`.
- Produces `contactLinks(opts: { hasResume: boolean }): { label: string; href: string }[]` in `src/lib/contact.ts`, in the order GitHub, LinkedIn, Email, `Résumé (PDF)`. Email href is `mailto:guilherme.arsenio@proton.me`. The résumé entry (`/resume.pdf`) is present only when `hasResume`.
- Produces `Seal.astro` with props `{ glyph: string; caption: string; seed: string; size?: 'lg' | 'sm' }`. Markup: `<span class="seal" style="--tilt: <sealTilt(seed)>deg"><span lang="ja" aria-hidden="true">glyph</span></span><span class="seal-caption">caption</span>`.
- Produces `CaseSheet.astro` with props `{ case: ArrangedCase<…>; featured: boolean }`, reused by Task 4's pager.
- Produces `buildFixture(name: string): Promise<{ outDir: string; code: number; output: string }>` in `tests/build/helpers.ts`. It runs `astro build --outDir .tmp/dist-<name>` with `CONTENT_ROOT=tests/fixtures/<name>` and returns combined stdout and stderr. Results are cached per fixture name within a test run. Also `home(name: string): Promise<HTMLElement>`, which builds the fixture and returns its parsed `index.html`.

**Fixtures** (all text obviously fake, for example "Fixture case alpha. Not real content."):
- `content-all`: hero, process, two career entries, five cases with slugs `alpha, beta, katazuke, delta, epsilon` and orders 1 to 5. `epsilon` is the edge case: title of 110 characters, caption `put in order twice over`, no `repo`, no `metric`. `alpha` has both `repo` and `metric`.
- `content-one`: hero, process, one career entry, only `beta` (order 2).
- `content-zero`: hero, process, one career entry, no cases.
- `content-no-hero`, `content-no-career`: `content-one` minus that content.
- `content-bad-case`: `content-one` with `beta`'s second heading renamed `## Decisions`.
- `content-bad-glyph`: `content-one` with `beta`'s seal glyph set to `漢`, which is not in `SEAL_GLYPHS`.

- [ ] **Step 1: Write the fixtures and the failing tests.**

```ts
// home.test.ts (parse built HTML with node-html-parser; 120 s timeout per build)
test('all cases published', async () => {
  const root = await home('content-all');
  expect(root.querySelectorAll('[data-section]').map(s => s.getAttribute('data-section')))
    .toEqual(['hero', 'cases', 'career', 'process', 'stack', 'contact']);
  const cases = root.querySelectorAll('[data-case]');
  expect(cases.map(c => c.getAttribute('data-case'))).toEqual(['alpha', 'beta', 'katazuke', 'delta', 'epsilon']);
  expect(cases.map(c => c.querySelector('[data-case-number]')!.text.trim())).toEqual(['01', '02', '03', '04', '05']);
  expect(cases.filter(c => c.hasAttribute('data-featured')).map(c => c.getAttribute('data-case'))).toEqual(['alpha']);
  expect(cases[0].querySelectorAll('[data-question]').map(q => q.text.trim())).toEqual([...CASE_HEADINGS]);
  expect(root.querySelector('[data-katazuke-pointer]')).not.toBeNull();
  expect(cases.every(c => c.querySelector('a[href^="/cases/"]'))).toBe(true);
});
test('optional fields leave nothing behind', async () => {
  const root = await home('content-all');
  const eps = root.querySelector('[data-case="epsilon"]')!;
  expect(eps.querySelector('[data-repo]')).toBeNull();
  expect(eps.querySelector('[data-metric]')).toBeNull();
  expect(root.querySelector('a[href="/resume.pdf"]')).toBeNull();
});
test('one case published', async () => {
  const root = await home('content-one');
  const cases = root.querySelectorAll('[data-case]');
  expect(cases.length).toBe(1);
  expect(cases[0].querySelector('[data-case-number]')!.text.trim()).toBe('01');
  expect(cases[0].hasAttribute('data-featured')).toBe(true);
  expect(root.querySelector('[data-katazuke-pointer]')).toBeNull();
});
test('no cases published', async () => {
  const root = await home('content-zero');
  expect(root.querySelector('[data-section="cases"]')).toBeNull();
  expect(root.querySelectorAll('nav a').map(a => a.text.trim())).toEqual(['Career', 'Process', 'Stack', 'Contact']);
});
test('missing hero or career fails the build with the reason', async () => {
  const a = await buildFixture('content-no-hero');
  expect(a.code).not.toBe(0);
  expect(a.output).toContain('Cannot build: hero content is missing');
  const b = await buildFixture('content-no-career');
  expect(b.code).not.toBe(0);
  expect(b.output).toContain('Cannot build: career content is missing');
});
test('a case that breaks the four-heading rule fails the build and names the case', async () => {
  const r = await buildFixture('content-bad-case');
  expect(r.code).not.toBe(0);
  expect(r.output).toContain('beta: expected H2 headings');
});
test('a seal glyph outside the fixed list fails the build', async () => {
  const r = await buildFixture('content-bad-glyph');
  expect(r.code).not.toBe(0);
  expect(r.output).toContain('seal');
});
```

`contact.test.ts` asserts the order, the `mailto:` href, and that the résumé entry appears only with `hasResume: true`.

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.

- [ ] **Step 3: Implement `load.ts`, `contact.ts`, `stack.ts` and the components, then compose `index.astro`** to match `full-page.html` section by section: hero with two era marks (open ring, filled flare dot); featured sheet with the four short answers, chips and a "Read the full case" link underlined in flare; remaining cases as small sheets in a two-column grid; career rows; four process steps on silk sheets plus the "What stays mine" strip; grouped stack chips; contact links and the seal sentence, with `sealNoteKatazuke` inside `data-katazuke-pointer` linking to the katazuke case. `stack.ts` holds the six groups and tags exactly as in the mockup. In dev, a missing hero or career renders a visible placeholder naming the file instead of throwing. `Contact.astro` computes `hasResume` from the existence of `public/resume.pdf`.

- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.

- [ ] **Step 5: Compare by eye.** Run `CONTENT_ROOT=tests/fixtures/content-all pnpm dev` and open the mockup beside it. Sheets, seals, type and spacing should read as the same design.

- [ ] **Step 6: Commit** `feat: home page with partial-publication rules`.

---

### Task 4: Case pages and 404

**Files:**
- Create: `src/pages/cases/[slug].astro`, `src/components/CaseHeader.astro`, `src/components/CasePager.astro`, `src/pages/404.astro`
- Modify: `src/styles/global.css`
- Test: `tests/build/cases.test.ts`

**Interfaces:**
- Consumes: `loadSite()`, `Seal.astro`, `CaseSheet.astro`, `Base.astro`.
- Produces: one page per published case at `/cases/<slug>/`. `getStaticPaths` returns `{ params: { slug }, props: { slug } }` for each entry of `loadSite().cases`.

Layout, within the spec's visual system: a silk header sheet carrying the large seal and caption, `Case NN · name`, the title, chips, the metric chip and the repository link when present; then the Markdown body as a navy-ground prose column capped at `--prose`, each H2 in Shippori Mincho under a small mono label; tables for measured numbers; blockquotes rendered as small silk sheets for spec and findings excerpts; a pager to the previous and next published case and a link back to `/#cases`.

- [ ] **Step 1: Write the failing tests.**

```ts
test('every published case has a page with the four sections in order', async () => {
  const { outDir } = await buildFixture('content-all');
  for (const slug of ['alpha', 'beta', 'katazuke', 'delta', 'epsilon']) {
    const root = parse(await readFile(`${outDir}/cases/${slug}/index.html`, 'utf8'));
    expect(root.querySelectorAll('main h2').map(h => h.text.trim())).toEqual([...CASE_HEADINGS]);
    expect(root.querySelectorAll('h1').length).toBe(1);
    expect(root.querySelector('.seal [lang="ja"]')!.getAttribute('aria-hidden')).toBe('true');
    expect(root.querySelector('.seal-caption')!.text.trim().length).toBeGreaterThan(0);
  }
});
test('repository link and metric appear only when the case has them', async () => {
  const { outDir } = await buildFixture('content-all');
  const alpha = parse(await readFile(`${outDir}/cases/alpha/index.html`, 'utf8'));
  const eps = parse(await readFile(`${outDir}/cases/epsilon/index.html`, 'utf8'));
  expect(alpha.querySelector('[data-repo]')).not.toBeNull();
  expect(alpha.querySelector('[data-metric]')).not.toBeNull();
  expect(eps.querySelector('[data-repo]')).toBeNull();
  expect(eps.querySelector('[data-metric]')).toBeNull();
});
test('pager stops at the ends; unpublished cases have no page', async () => {
  const all = (await buildFixture('content-all')).outDir;
  const first = parse(await readFile(`${all}/cases/alpha/index.html`, 'utf8'));
  expect(first.querySelector('[data-pager="prev"]')).toBeNull();
  expect(first.querySelector('[data-pager="next"]')!.getAttribute('href')).toBe('/cases/beta/');
  const one = (await buildFixture('content-one')).outDir;
  expect(existsSync(`${one}/cases/alpha`)).toBe(false);
});
test('404 page exists and links home', async () => {
  const { outDir } = await buildFixture('content-zero');
  expect(parse(await readFile(`${outDir}/404.html`, 'utf8')).querySelector('a[href="/"]')).not.toBeNull();
});
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement the page, the two components and `404.astro`.**
- [ ] **Step 4: Run `pnpm test`.** Expected: PASS.
- [ ] **Step 5: Author checkpoint.** Serve the `content-all` fixture, open `/cases/alpha/`, and show it to the author. Record his decision. Do not start Task 10 until he has accepted the case page layout; apply requested changes here first.
- [ ] **Step 6: Commit** `feat: case pages and 404`.

---

### Task 5: Seal glyph font and stamp motion

**Files:**
- Create: `scripts/subset-seal-font.mjs`, `src/assets/fonts/shippori-mincho-700-seals.woff2`, `src/scripts/seal-stamp.ts`
- Modify: `src/styles/fonts.css`, `src/styles/global.css`, `src/layouts/Base.astro`, `package.json` (script `fonts:seals`)
- Test: `tests/unit/seal-font.test.ts`

**Interfaces:**
- Consumes: `SEAL_GLYPHS`.
- Produces: a committed WOFF2 holding only the `SEAL_GLYPHS`, and an `@font-face` in `fonts.css` for family `Shippori Mincho`, weight 700, whose `unicode-range` lists exactly those code points, so the Latin face from Task 1 and this face share one family name.
- Produces the DOM contract for motion: the script adds class `js` to `<html>`, sets `data-stamp="pending"` on seals outside the viewport at load, and switches each to `data-stamp="struck"` once, when 60% visible. It does nothing when `matchMedia('(prefers-reduced-motion: reduce)')` matches.

- [ ] **Step 1: Write the failing test.**

```ts
test('the shipped seal font covers every seal glyph and nothing more', async () => {
  const font = fontkit.create(await readFile('src/assets/fonts/shippori-mincho-700-seals.woff2'));
  for (const g of SEAL_GLYPHS) expect(font.hasGlyphForCodePoint(g.codePointAt(0)!)).toBe(true);
  expect(font.hasGlyphForCodePoint('漢'.codePointAt(0)!)).toBe(false);
  expect((await stat('src/assets/fonts/shippori-mincho-700-seals.woff2')).size).toBeLessThan(40_000);
});
test('fonts.css declares exactly the seal code points', async () => {
  const css = await readFile('src/styles/fonts.css', 'utf8');
  for (const g of SEAL_GLYPHS) expect(css.toUpperCase()).toContain('U+' + g.codePointAt(0)!.toString(16).toUpperCase());
});
```

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL, file missing.
- [ ] **Step 3: Implement `scripts/subset-seal-font.mjs`.** Input: `node_modules/@fontsource/shippori-mincho/files/shippori-mincho-japanese-700-normal.woff2`. Subset with `subset-font` to `SEAL_GLYPHS.join('')`, target `woff2`. Exit non-zero naming any glyph the source font lacks. Run `pnpm fonts:seals`, add the `@font-face`, add `fontkit` as a dev dependency.
- [ ] **Step 4: Implement `seal-stamp.ts` and the CSS.** `.seal` is fully visible by default. `html.js .seal[data-stamp="pending"]` is transparent and scaled to 1.35 at its tilt. `.seal[data-stamp="struck"]` runs a 320 ms keyframe to scale 1, opacity 1. All of it sits inside `@media (prefers-reduced-motion: no-preference)`. Load the script from `Base.astro` as a module.
- [ ] **Step 5: Run `pnpm test`.** Expected: PASS. Behaviour is pinned by Task 6.
- [ ] **Step 6: Commit** `feat: subset seal font and stamp animation`.

---

### Task 6: Site-wide verification suite

**Files:**
- Create: `playwright.config.ts`, `tests/e2e/global-setup.ts`, `tests/e2e/{a11y,layout,no-js,motion,network,keyboard}.spec.ts`, `tests/build/links.test.ts`
- Modify: `package.json` (dev dependencies `@playwright/test`, `@axe-core/playwright`, `sirv-cli`; script `verify` = `pnpm test && pnpm test:e2e`)

**Interfaces:**
- Consumes: `buildFixture`, the selector contract, the motion contract from Task 5.
- Produces: `pnpm verify`, the single command CI runs. Global setup builds `content-all` to `.tmp/dist-content-all`; `webServer` serves it with `sirv` on port 4399. Setting `SITE_DIR=dist` makes the same suite run against a real build (used in Task 12).

- [ ] **Step 1: Write the specs.**
  - `a11y.spec.ts`: for every `.html` file in the served directory, `new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()` returns `violations` equal to `[]`.
  - `layout.spec.ts`: for widths 320, 360, 768 and 1440, on `/` and `/cases/epsilon/`, `document.documentElement.scrollWidth <= clientWidth`. At 1440 the bounding width of `[data-section="cases"] .col` is at most 1080. On `/` at 320 and 1440, for every `[data-case]`, the boxes of `.seal` and `.seal-caption` do not intersect the box of the case title.
  - `no-js.spec.ts`: with `javaScriptEnabled: false`, every `.seal` has computed `opacity` `"1"`, and clicking the first case link reaches a page with four `h2`.
  - `motion.spec.ts`: by default, the last `.seal` on `/` starts `data-stamp="pending"`, becomes `struck` after `scrollIntoViewIfNeeded()`, and is still `struck` after scrolling to the top and back. With `reducedMotion: 'reduce'`, no `.seal` has a `data-stamp` attribute and all have opacity 1.
  - `network.spec.ts`: on `/` and one case page, every request URL has the page's origin or the `data:` scheme.
  - `keyboard.spec.ts`: the first Tab focuses the skip link; activating it moves focus into `#main`; continued Tab reaches every `nav a` in document order.
  - `links.test.ts`: in the built `content-all` output, every `href` and `src` that is site-relative resolves to an existing file, and every `#fragment` exists as an `id` in its target document.
- [ ] **Step 2: Run `pnpm verify`.** Expected: any failure here is a real defect in Tasks 1 to 5. Fix it in the owning file, not in the test.
- [ ] **Step 3: Run `pnpm verify` again.** Expected: PASS.
- [ ] **Step 4: Commit** `test: accessibility, layout, no-JS, motion, network and link checks`.

---

### Task 7: Private-name check, approve command and pre-push hook

**Files:**
- Create: `scripts/lib/private-names.mjs`, `scripts/check-private.mjs`, `scripts/approve.mjs`, `scripts/install-hooks.mjs`
- Modify: `package.json` (scripts `check:private`, `approve`, `prepare`)
- Test: `tests/unit/private-names.test.ts`, `tests/unit/approve.test.ts`

**Interfaces:**
- Produces, in `scripts/lib/private-names.mjs`:

```js
/** @typedef {{ term: string, exact: boolean }} DenyEntry */
/** @typedef {{ term: string, line: number, column: number }} Hit */
export function parseDenylist(source) {}            // => DenyEntry[]
export function findPrivateNames(text, entries) {}  // => Hit[]
```

- Denylist format (`.private/denylist.txt`): one entry per line; blank lines and lines starting with `#` are ignored. A plain line matches as a whole word, case-insensitively. A line starting with `=` matches as a whole word, case-sensitively (for acronyms that are ordinary words in lower case). "Whole word" means not preceded or followed by a Unicode letter or digit. Entries are matched literally, never as regular expressions.
- Produces `approve(relPath: string, opts: { cwd: string; denylist: DenyEntry[] | null; stage?: boolean }): { from: string; to: string }` in `scripts/approve.mjs`, also runnable as `pnpm approve <path relative to .private/drafts>`.

- [ ] **Step 1: Write the failing tests.** All names are invented.

```ts
const list = parseDenylist('# comment\n\nAcme Widgets\n=ZED\nSociété Générique\nA.B+C\n');
test('parses entries and flags', () => expect(list).toEqual([
  { term: 'Acme Widgets', exact: false }, { term: 'ZED', exact: true },
  { term: 'Société Générique', exact: false }, { term: 'A.B+C', exact: false }]));
test('plain entries match case-insensitively as whole words', () => {
  expect(findPrivateNames('Built for acme widgets.', list).map(h => h.term)).toEqual(['Acme Widgets']);
  expect(findPrivateNames('acme widgetsmith', list)).toEqual([]);
});
test('exact entries need the same case and a word boundary', () => {
  expect(findPrivateNames('Zed is fine; zedonk; prized', list)).toEqual([]);
  expect(findPrivateNames('ZED shipped', list).map(h => h.term)).toEqual(['ZED']);
});
test('accents and regex characters are literal', () => {
  expect(findPrivateNames('SOCIÉTÉ GÉNÉRIQUE', list).length).toBe(1);
  expect(findPrivateNames('AxB+C', list)).toEqual([]);
  expect(findPrivateNames('uses A.B+C daily', list).length).toBe(1);
});
test('reports line and column', () =>
  expect(findPrivateNames('first\n  acme widgets', list)[0]).toMatchObject({ line: 2, column: 3 }));
```

`approve.test.ts`, in a temporary directory with `stage: false`: moves `.private/drafts/cases/alpha.md` to `src/content/cases/alpha.md`; throws `/already approved/` when the destination exists; throws `/private name/` and leaves the draft in place when it contains a denylist hit; throws `/outside the drafts folder/` for `../x.md`.

- [ ] **Step 2: Run `pnpm test`.** Expected: FAIL.
- [ ] **Step 3: Implement the library and `approve.mjs`.** With `stage` true (the CLI default) it runs `git add` on the destination and prints a reminder to commit.
- [ ] **Step 4: Implement `scripts/check-private.mjs`.** If `.private/denylist.txt` is absent, print `private-name check skipped: .private/denylist.txt not found` and exit 0. Otherwise scan: the path and content of every text file from `git ls-files`; text files under `dist/` when it exists; every commit message from `git log --format=%B`. Also fail if `git ls-files .private` or `git diff --cached --name-only -- .private` returns anything. Print `path:line:column  term` per hit and exit 1 on any. With `--file <path>...` it scans only the given files instead, tracked or not; drafts and downloaded pages are checked this way.
- [ ] **Step 5: Implement `scripts/install-hooks.mjs`.** Inside a git work tree it writes `.git/hooks/pre-push` (`#!/bin/sh` then `exec pnpm check:private`), mode 755; elsewhere it exits 0 silently.
- [ ] **Step 6: Run `pnpm test`, then `pnpm install` and `pnpm check:private`.** Expected: tests PASS; the hook file exists; the check prints the skip line when no denylist is present.
- [ ] **Step 7: Ask the author to create `.private/denylist.txt`** with the client names and internal codenames he must never publish, then run `pnpm check:private`. Expected: exit 0, nothing found. The file is never read aloud into a commit, a test or a document.
- [ ] **Step 8: Commit** `feat: private-name check, approve command and pre-push hook`.

---

### Task 8: CI, deploy workflow, favicon and social image

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/deploy.yml`, `public/favicon.svg`, `public/og.png`, `scripts/make-og.mjs`
- Modify: `src/layouts/Base.astro` (icon, Open Graph and Twitter card meta), `README.md`

**Interfaces:**
- Consumes: `pnpm verify`, `pnpm build`.
- Produces: `ci.yml` on every push and pull request: `actions/checkout@v7`, pnpm setup, `actions/setup-node` with Node 24 and pnpm cache, `pnpm install --frozen-lockfile`, `pnpm exec playwright install --with-deps chromium`, `pnpm verify`.
- Produces: `deploy.yml` on `workflow_dispatch` and on push to `main`. Permissions `contents: read`, `pages: write`, `id-token: write`. Job `build` runs only `if: github.event_name == 'workflow_dispatch' || vars.SITE_LIVE == 'true'` and uses `withastro/action@v6` with Node 24 and pnpm. Job `deploy` needs `build`, uses environment `github-pages` and `actions/deploy-pages@v5`. Until the author sets `SITE_LIVE`, pushes deploy nothing.

- [ ] **Step 1: Draw `public/favicon.svg`:** a flare disc with a thin double ring, tilted, using only the three colours.
- [ ] **Step 2: Write `scripts/make-og.mjs`,** which uses Playwright to render a 1200 by 630 card (navy ground, the name in Shippori Mincho, one seal) and writes `public/og.png`. Run it once and commit the image.
- [ ] **Step 3: Add head meta to `Base.astro`:** `link rel="icon"`, `og:title`, `og:description`, `og:image` as an absolute URL from `site.url`, `og:type`, `twitter:card` `summary_large_image`, and a canonical link.
- [ ] **Step 4: Write both workflows.** Check each action's current major on its repository page before pinning; the tags above were current on 2026-12-07.
- [ ] **Step 5: Run `pnpm verify`.** Expected: PASS, including the palette lint over `public/favicon.svg` and the network spec with the new meta.
- [ ] **Step 6: Extend `README.md`** with: the draft and approval flow (`pnpm dev:drafts`, `pnpm approve`), the private-name check, and the fact that the site's own spec and plan live in `docs/superpowers/`.
- [ ] **Step 7: Commit** `ci: verification workflow, gated Pages deploy, icon and social image`.

---

### Task 9: Home copy, drafted then approved

**Files:**
- Create (untracked): `.private/drafts/home/hero.md`, `.private/drafts/home/process.md`, `.private/drafts/career/caixa-magica.md`, `.private/drafts/career/wallid.md`
- Create on approval: the same paths under `src/content/`

- [ ] **Step 1: Draft the four files** from the approved mockup's copy and the author's public résumé. Career bullets stay at résumé level of detail: domain and stack, no client, no internal metric. The WalliD entry may carry `links` to that employer's public open-source repositories.
- [ ] **Step 2: Run `pnpm dev:drafts`** and give the author the local URL. He rewrites the stance line and the bullets in his own words. Nothing here is published as drafted.
- [ ] **Step 3: For each file the author approves by name, run `pnpm approve <path>`,** then `pnpm check:private` and `pnpm verify`, and, once the hero and at least one career file are approved (before that the real build fails by design), `pnpm verify:site`. Expected: all pass.
- [ ] **Step 4: Commit each approved file separately,** for example `content: approve hero`.

---

### Task 10: Cases 01 to 04, drafted from evidence then approved

**Files:**
- Create (untracked): `.private/drafts/cases/{phonecam,transcriba,katazuke,lazyhabit}.md`, and for each an evidence file `.private/sources/<slug>.md`. Never put evidence notes inside `.private/drafts/`: a `*.md` file beside a draft is loaded as a case in preview and breaks the build.
- Create on approval: `src/content/cases/<slug>.md`

Fixed front matter from the spec: orders 1 to 4; seals `写` capture, `記` record, `整` put in order, `習` practice; names, one-line titles and stack as in the spec's table. Evidence folders and files are listed in the spec under "Where case content comes from". Do one case at a time, phonecam first.

- [ ] **Step 1: Check the kanji.** Look up each of the five seal glyphs in a Japanese dictionary and confirm the caption is among its listed meanings. Report any mismatch to the author with a proposed replacement before drafting. Changing a glyph means updating `SEAL_GLYPHS` and re-running `pnpm fonts:seals`.
- [ ] **Step 2: For one case, read the evidence and write `.private/sources/<slug>.md`:** every claim the draft will make, each with the file and line or the commit that supports it. Start from the spec's seed stories and re-verify each against its source. Drop any claim with no source.
- [ ] **Step 3: Write the draft.** Four H2 sections with the exact labels. "What the first build got wrong" says who caught the defect: the review pass, or the author testing on real hardware. Numbers carry their test conditions. Excerpts from the project's own spec or findings are short blockquotes. Write the four `short` answers. Set `repo` only for a repository that is public on the day of approval. Leave "Problem" as a clearly marked draft for the author to rewrite.
- [ ] **Step 4: Run `pnpm dev:drafts`** and give the author the case URL and `.private/sources/<slug>.md`. He rewrites "Problem", corrects anything he would not defend at a whiteboard, and approves or rejects.
- [ ] **Step 5: On approval run `pnpm approve cases/<slug>.md`,** then `pnpm check:private`, `pnpm verify` and `pnpm verify:site`. Expected: all pass. Commit `content: approve <slug> case`. The sources file stays in `.private/sources/`.
- [ ] **Step 6: Repeat Steps 2 to 5** for transcriba, katazuke and lazyhabit.

---

### Task 11: Case 05, written with the author

**Files:**
- Create (untracked): `.private/drafts/cases/credential-platform.md`
- Create on approval: `src/content/cases/credential-platform.md`

Front matter: order 5; name `at work`; seal `証`, caption `proof`; title and stack from the spec's table; no `repo`.

- [ ] **Step 1: Interview the author** for the four answers. He supplies the material; nothing is read from work folders into this repository or its drafts beyond what he dictates.
- [ ] **Step 2: Draft at résumé level of detail:** domain, architecture decisions, standards and stack. No client, no country, no codename, no internal metric, no screenshot.
- [ ] **Step 3: Run `pnpm check:private --file .private/drafts/cases/credential-platform.md`.** Expected: nothing found. Then the author reads every sentence against the spec's first anti-goal; the check is a net, not the judgment.
- [ ] **Step 4: On his approval run `pnpm approve cases/credential-platform.md`,** `pnpm check:private`, `pnpm verify`, `pnpm verify:site`. Commit `content: approve work case`.

---

### Task 12: Launch

Every step that changes something public waits for the author's explicit go, given at the time.

- [ ] **Step 1: Confirm launch content.** Hero and career approved and at least one case published. Run `pnpm verify:site`. Expected: all pass on the real build. Then do the manual keyboard pass on `pnpm preview`: Tab through the home page and one case page, confirming every link is reachable, in reading order, with a visible focus ring.
- [ ] **Step 2: Résumé.** Ask the author for the PDF path. Run `pdfinfo <file>` and read Title, Author, Creator and Producer. If any holds something private, rebuild without document metadata (`qpdf --empty --pages <in> -- <out>`) and re-check. Scan its text too: `pdftotext <file> <tmp file>` then `pnpm check:private --file <tmp file>`. Expected: nothing found. On his go, copy it to `public/resume.pdf`, run `pnpm verify:site`, commit `content: add résumé`.
- [ ] **Step 3: Merge `feat/site` into `main` locally** once the whole-branch review is done.
- [ ] **Step 4: On the author's go, connect and push without force.** Add `origin` as the existing `chaingenhash.github.io` repository, fetch, and push `main` as a new branch. The old default branch and its placeholder README are left untouched.
- [ ] **Step 5: On the author's go, switch the repository's default branch to `main` and its Pages source to GitHub Actions.**
- [ ] **Step 6: On the author's go, set the repository variable `SITE_LIVE` to `true` and run the deploy workflow.**
- [ ] **Step 7: Smoke-check the live site.** The home page and every case page return 200; the home page contains the author's name; each page saved under `.tmp/live/` passes `pnpm check:private --file`; no console errors.
- [ ] **Step 8: Tell the author** the old default branch can be deleted when he chooses. Do not delete it.

# Portfolio

A small static personal portfolio site built with Astro. Three colours, self-hosted fonts, no client-side JavaScript required, no requests to other origins.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm install` | Install dependencies |
| `pnpm dev` | Start the dev server |
| `pnpm dev:drafts` | Dev server with draft content previewed (`PREVIEW_DRAFTS=1`) |
| `pnpm build` | Build the static site into `dist/` |
| `pnpm test` | Run the unit and build tests (Vitest) |
| `pnpm test:e2e` | Run the browser tests (Playwright) |
| `pnpm verify` | Unit and build tests, then browser tests, all against the test fixtures in `tests/fixtures/`, never the real content. CI runs this |
| `pnpm verify:site` | Check the real site: build `src/content` into `dist/`, run the private-name check, the link check on `dist/`, then the browser tests against `dist/`. Run it after approving content. The deploy workflow runs it before publishing |
| `pnpm check:links <dir>` | Check a built site: internal links and fragments resolve, and nothing loads from another origin |
| `pnpm approve <path>` | Move an approved draft into `src/content` (see below) |
| `pnpm check:private` | Scan for names on the private list (see below) |
| `pnpm og` | Regenerate the social card `public/og.png`. Run it under the Node version in `mise.toml` (it imports TypeScript files directly) |
| `pnpm fonts:seals` | Rebuild the seal font subset in `src/assets/fonts/` |

Node 24 is pinned in `mise.toml`; the minimum supported version is in `package.json`.

## Drafts and approval

Prose that has not been approved never goes in the repository. Drafts live under `.private/drafts/`, which is git-ignored, with the same layout as `src/content/`. `pnpm dev:drafts` previews them. Evidence and notes for a draft go in `.private/sources/<slug>.md`, never inside `.private/drafts/`: any `*.md` file there is loaded as content in preview and breaks the build.

When a draft is approved, run `pnpm approve cases/example.md` (a path relative to `.private/drafts/`). It moves the file into `src/content/` and stages it. It refuses when:

- the path is outside the drafts folder, or the draft does not exist;
- the destination already exists;
- a draft marker is still in the file: a blockquote line starting with the word DRAFT, in any case, with or without emphasis (`> DRAFT`, `>draft`, `> **Draft**`);
- the private list is absent, empty or malformed (see below), or the text contains a name from it.

Review the staged change, then commit it. The real site does not build until the required content exists, which is intended. Once the hero and career are approved, run `pnpm verify:site` after each approval.

## Private-name check

`pnpm check:private` scans tracked files, built output (`dist/`, when present) and git history for names on a private list. History means every commit reachable from any local branch or tag: its message and every line it added, because a push publishes history, not only the latest files. A name that was committed and later edited out still fails the check, reported as `<short sha> <path>`; history must then be rewritten before anything is pushed. The list lives only in the git-ignored `.private/denylist.txt`. A pre-push hook runs the check; `pnpm install` installs it, unless git's `core.hooksPath` points outside this repository, in which case it says so in one line and writes nothing there (run the check yourself before pushing). Without the list the check cannot do its job, so keep it on each machine you push from. `pnpm check:private --file <path>...` scans only the given files.

The list format:

- one entry per line; blank lines are ignored;
- comments are whole lines starting with `#`; a `#` after an entry is refused, because it would become part of the entry;
- a plain entry matches as a whole word (or words), in any letter case;
- an entry starting with `=` matches in exact case only;
- entries are literal text, not patterns. The words of a multi-word entry match across line breaks, repeated spaces, no-break spaces and Markdown emphasis; built HTML is also read as rendered text, so tags and character references do not hide a name.

Hits are reported by location only (`path:line:column`), never by the matched text. The check exits 0 when everything is clean and prints one summary line with counts. Without a list it still exits 0, but prints `private-name check SKIPPED: no list at .private/denylist.txt — nothing was checked` (a fresh clone has no list). It exits 1 when it finds a name or a tracked or staged `.private`, and 2 when it cannot run: an empty list, an inline comment, no git work tree to scan, or a failing git command.

## Deploy

`.github/workflows/ci.yml` runs `pnpm verify` on every push and pull request.

`.github/workflows/deploy.yml` publishes to GitHub Pages, but it is gated. Its first job, `check`, runs only on a manual dispatch (Actions, Deploy, Run workflow) or when the repository variable `SITE_LIVE` is `true`; it runs `pnpm verify:site`. The `build` job needs `check` and `deploy` needs `build`, so until then a push to `main` deploys nothing, and a failing real-site check stops the deploy. Only the `deploy` job can write to Pages. In the repository settings, set Pages to the GitHub Actions source, and add `SITE_LIVE` under Actions variables when the site is ready.

## Design and plan

- Spec: [`docs/superpowers/specs/2026-12-07-portfolio-design.md`](docs/superpowers/specs/2026-12-07-portfolio-design.md)
- Plan: [`docs/superpowers/plans/2026-12-07-portfolio-site.md`](docs/superpowers/plans/2026-12-07-portfolio-site.md)

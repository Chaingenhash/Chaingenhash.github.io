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
| `pnpm verify` | Run everything: unit and build tests, then browser tests. CI runs this |
| `pnpm approve <path>` | Move an approved draft into `src/content` (see below) |
| `pnpm check:private` | Scan for names on the private list (see below) |
| `pnpm og` | Regenerate the social card `public/og.png` |
| `pnpm fonts:seals` | Rebuild the seal font subset in `src/assets/fonts/` |

Node 24 is pinned in `mise.toml`; the minimum supported version is in `package.json`.

## Drafts and approval

Prose that has not been approved never goes in the repository. Drafts live under `.private/drafts/`, which is git-ignored, with the same layout as `src/content/`. `pnpm dev:drafts` previews them.

When a draft is approved, run `pnpm approve cases/example.md` (a path relative to `.private/drafts/`). It moves the file into `src/content/` and stages it. It refuses when:

- the path is outside the drafts folder, or the draft does not exist;
- the destination already exists;
- the `> DRAFT` marker line is still in the file;
- the text contains a name from the private list.

Review the staged change, then commit it. The real site does not build until the required content exists, which is intended.

## Private-name check

`pnpm check:private` scans tracked files, built output and commit messages for names on a private list. The list lives only in the git-ignored `.private/denylist.txt`. A pre-push hook runs the check; `pnpm install` installs it. Without the list the check cannot do its job, so keep it on each machine you push from.

## Deploy

`.github/workflows/ci.yml` runs `pnpm verify` on every push and pull request.

`.github/workflows/deploy.yml` publishes to GitHub Pages, but it is gated. The build job runs only on a manual dispatch (Actions, Deploy, Run workflow) or when the repository variable `SITE_LIVE` is `true`. Until then a push to `main` deploys nothing. In the repository settings, set Pages to the GitHub Actions source, and add `SITE_LIVE` under Actions variables when the site is ready.

## Design and plan

- Spec: [`docs/superpowers/specs/2026-12-07-portfolio-design.md`](docs/superpowers/specs/2026-12-07-portfolio-design.md)
- Plan: [`docs/superpowers/plans/2026-12-07-portfolio-site.md`](docs/superpowers/plans/2026-12-07-portfolio-site.md)

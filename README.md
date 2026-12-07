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
| `pnpm test:e2e` | Run the browser tests (Playwright, added in a later task) |

Node 24 is pinned in `mise.toml`; the minimum supported version is in `package.json`.

## Design and plan

- Spec: [`docs/superpowers/specs/2026-12-07-portfolio-design.md`](docs/superpowers/specs/2026-12-07-portfolio-design.md)
- Plan: [`docs/superpowers/plans/2026-12-07-portfolio-site.md`](docs/superpowers/plans/2026-12-07-portfolio-site.md)

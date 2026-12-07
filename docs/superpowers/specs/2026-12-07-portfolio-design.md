# Portfolio site — design

Date: 2026-12-07
Status: approved by the author, 2026-12-07

This repository is public. Nothing in it, this document included, may name a client or
describe internal work material. See "Anti-goals".

## Intent

A personal portfolio site for Guilherme Arsénio, software developer, covering the whole
career: two employers and a set of personal projects.

The why: since 2026 most of the author's code is written by AI agents that he directs. A
technical interviewer will ask "what did you actually program, if AI wrote it?". The site is
the answer, given before the question is asked. It shows the parts agents did not decide:
which problem to solve, which trade-offs to take, what the first build got wrong and how it
was caught, and what would change at scale. It also shows the six years of hand-written code
that came first, because that is why the author can tell when generated code is wrong.

Audience: technical interviewers and hiring engineers. They skim the home page, then open
one or two cases to probe.

## Goals

- State openly that agents write most of the code, and make the author's own contribution
  concrete and checkable.
- Present five cases with one fixed skeleton, so a reader can compare them.
- Show the career before agents as evidence of judgment.
- Show the working process: spec, plan, build, review.
- Every claim on the site is one the author can defend live, with the code open.
- Look like nothing else: the palette and stamp motif of katazuke, one of the cases.

## Non-goals (v1)

Blog, CMS, contact form, analytics, cookies, comments, light theme or theme toggle,
Portuguese translation, search, any backend. Other personal projects beyond the five cases.

## Anti-goals

If any of these happen the site has failed, even if it works:

- **Naming a client, or exposing internal work material.** Work is described by domain and
  stack only, at the level of detail of the author's public résumé. Employer names
  (WalliD, Caixa Mágica Software) are allowed. Client names, internal codenames, tender or
  contract details, internal metrics and screenshots of work products are not. This covers
  copy, metadata, alt text, file names, commit messages and documents in this repo.
- **A claim the author cannot defend.** No invented motives, no embellished debugging
  stories, no numbers without the conditions they were measured under.
- **Reading as AI evangelism.** The subject is engineering judgment. Agents are the tool.
- **Decoration that hides the text**, or kanji a reader cannot understand.

## Constraints

- Static site, hosted on GitHub Pages as the author's user site
  (`chaingenhash.github.io`). No server.
- English.
- Works with JavaScript disabled. JavaScript only adds the seal animation.
- WCAG 2.1 AA.
- No third-party requests at runtime: fonts are self-hosted, no trackers, no CDN assets.
- One developer, built with agents. The site's own repo keeps its spec and plan, which is
  the process the site describes.
- Commits use the author's personal git identity, set in this repo's local config.

## Approaches considered

**Structure.** Three were weighed:

1. *Case files* (chosen). One home page; each flagship project gets the same four-part
   skeleton. Mirrors what an interviewer probes, keeps the hand-written years visible.
   Cost: needs true, verified stories for every case.
2. *Classic résumé site with an AI paragraph.* Fast and low risk, but the AI angle becomes
   a footnote and the interview question goes unanswered.
3. *Process-first.* Leads with a method for directing agents, projects as evidence.
   Strongest AI angle, but reads as evangelism and buries the career.

**Look.** Three directions in the same three colours were mocked up: stamp book (chosen),
sumi editorial (type only, no cards), washi paper (light page). Stamp book is closest to
katazuke and has the most character.

**Kanji.** Three treatments were mocked up: keep all and gloss all; one captioned kanji per
case (chosen); none. One per case keeps kanji only where it does a job, as the mark that
identifies a case, and prints its meaning beside it.

Approved mockups are kept locally and gitignored, in
`.superpowers/brainstorm/2125658-1796649934/content/`: `visual-direction.html`,
`kanji-treatment.html`, `full-page.html`. The last one is the reference for the home page.
Its structure and look are approved; its copy is draft.

## Decided

### Site map

- `/` home page, six sections in this order.
- `/cases/<slug>/` one page per case.
- `/404`.
- `/resume.pdf` the author's one-page résumé PDF (August 2026). It is copied in only on the
  author's explicit go, after its document metadata has been inspected for anything
  private. Until the file is present the résumé link is not rendered.

### Home page

1. **Hero.** Small label "Software developer · Lisbon". Name. A stance line of two or three
   sentences. Two era marks: an open ring for "2019 — 2025, written by hand", a filled
   flare dot for "2026 — now, directing agents".
2. **Cases.** Heading and one sentence of framing; the heading states no count. The first
   published case is a full sheet showing the four questions in short form, stack chips
   and a "Read the full case" link. The remaining published cases are smaller sheets in a
   two-column grid: seal, caption, name, one-line title, chips. Every sheet links to its
   case page. See "Partial publication".
3. **Career.** Two entries, newest first, each with dates, role, employer and three or four
   generic bullets. Sub-line: "Why I can tell when generated code is wrong." The WalliD
   entry may link to the employer's public open-source repositories.
4. **Process.** Four steps: Spec, Plan, Build, Review, one sentence each. Then a "What
   stays mine" strip: the problem, the trade-offs, the real-world check, the final call.
5. **Stack.** Grouped tags: languages, front end, mobile, back end, identity, AI.
6. **Contact and footer.** Links to GitHub, LinkedIn, email and the résumé PDF. The email
   is `guilherme.arsenio@proton.me`, as a plain `mailto:` link; no other address is ever
   published. One footer sentence explains where the seals
   come from (goshuin, the stamps collected at Japanese temples: one mark per finished
   thing) and, while the katazuke case is published, points at it.

### The case skeleton

Every case answers the same four questions, in this order, under these labels:

1. **Problem** — what the author wanted and why existing options did not do it. In the
   author's own words.
2. **Calls I made** — decisions and trade-offs: what was chosen, what was rejected, why.
3. **What the first build got wrong** — a real defect or wrong assumption, how it showed
   up, and who caught it. The copy says plainly whether it was caught by the review pass
   or by the author testing on real hardware.
4. **What I'd change** — what the author would do differently at scale or with hindsight.

A case page carries the four sections in full, plus measured numbers with their test
conditions and short excerpts from the project's own spec or findings files. A case may
carry a link to its repository when that repository is public; the field is optional.

Every case also carries a one- or two-sentence short form of each answer, used on the home
page, so any case can take the full-sheet slot.

The case page has no mockup. Its layout is the builder's call within the visual system
below: same ground, sheets, seal, type and column. The first built case page is shown to
the author for review before the remaining case pages are laid out.

### The five cases

| # | Name | Seal | Caption | One line | Stack |
|---|---|---|---|---|---|
| 01 | phonecam | 写 | capture | A spare phone as a low-latency webcam | Rust, Android, H.264 over RTP |
| 02 | transcriba | 記 | record | Audio in, readable document out, nothing leaves the machine | Rust, Tauri, whisper.cpp |
| 03 | katazuke | 整 | put in order | Shared-house chores that actually finish | React Native, Hono, Postgres |
| 04 | lazyhabit | 習 | practice | A habit tracker that behaves like a terminal | Vue 3, Hono, SQLite |
| 05 | at work | 証 | proof | A mobile driving-licence credential platform | Express, Vue 3, React Native, ISO 18013-5 |

Kanji meanings are the designer's reading and must be checked against a dictionary before
launch.

### Where case content comes from

Cases 01 to 04 are the author's own repositories. Each kept its design specs, plans and
findings. Stories are drafted from that evidence and from git history, never from memory
or invention.

| Case | Local folder (sibling of this repo) | Evidence to read |
|---|---|---|
| phonecam | `phonecam` | `docs/superpowers/specs/`, `docs/findings/`, `README.md` |
| transcriba | `transcriba` | `docs/superpowers/specs/`, `docs/superpowers/plan-2-carry-forward.md`, `plan-3-carry-forward.md`, `README.md`, `TODO.md` |
| katazuke | `house-planning` | `docs/superpowers/specs/`, `docs/superpowers/plans/`, git history |
| lazyhabit | `habitctl` | `CLAUDE.md`, `HANDOFF.md`, `docs/superpowers/specs/`, git history |

Seed stories already found, each to be re-verified against its source before it is written:

- phonecam: streaming only while an app holds the camera, with a grace period, because one
  video-call app toggles the camera several times while joining. Soft, waxy picture traced
  to default noise-reduction settings at high ISO and fixed in camera configuration.
  Raising the bitrate was measured and rejected. Latency and packet-loss figures.
- transcriba: a bundled-font path bug that broke PDF output in every installed copy and
  could not be reproduced in development; caught by running the real installer. GPU use
  reported only from an observed signal, never inferred from a build flag. Measured
  speed-ups per hardware class.
- katazuke: no rankings and no per-person scores, a written anti-goal. Two people claiming
  the same task at once. Undo revoking a seal it had not earned.
- lazyhabit: game logic in a framework-free package shared by web and API, with a
  regression fixture proving the port matches the prototype. Day rollover using server
  time instead of the user's timezone. Gaps in account deletion found in review.

Case 05 is work. Its material lives outside this repository. The author supplies the
content and approves every sentence against the anti-goal before it is published.

### Publishing gate

This repository is public and its history is never rewritten, so unapproved text is never
committed. (Designer's call, following from the anti-goals.)

- All prose that speaks for the author is gated: the hero stance line, the career bullets,
  the process sentences and every case. Labels, navigation, stack tags and the footer
  sentence about the seals are not gated.
- Drafts are written to a local folder outside version control (`.private/`). The local
  development server may read drafts from there for preview. The production build and CI
  never see them.
- Approval is the author reading a draft, rewriting what he wants, confirming he can
  defend every claim, and saying so. Only then is the file moved into the tracked content
  folder and committed. Tracked files carry no draft flag.
- The hero stance line, the "Problem" section of every case and the career bullets are the
  author's voice. Drafted text is offered for him to rewrite, never published as written.

### Partial publication

The site launches with whatever is approved and must look complete at every stage.
(Designer's calls.)

- The production build fails with a clear message when the hero or the career content is
  missing. Launch needs at least one published case; the build itself succeeds with none,
  and then omits the Cases section and its navigation link.
- Cases keep the fixed order of the table above. The visible case number is the position
  among published cases, so there are no gaps. The first published case takes the
  full-sheet slot.
- The Process section and its navigation link are omitted until its sentences are approved.
- The footer pointer to katazuke appears only while that case is published.

### Private-name check

A local file outside version control lists strings that must never appear: client names
and internal codenames. A check script reads it and fails if any entry occurs in the
source or in the built site, case-insensitively. It runs locally before every push. The
list is never committed, so CI cannot run it; the script says so and exits cleanly when
the list is absent.

### Visual system

Three colours, and only these. A fourth colour anywhere is a bug. Tints come from alpha.

| Token | Value | Use |
|---|---|---|
| navy | `#0D3651` | Page ground. Ink on paper sheets. |
| flare | `#EB313F` | Seals, the filled era mark, underlines and rules. Never body text. |
| silk | `#FFF7AE` | Paper sheets. Text on navy. |

Measured contrast: silk on navy 11.5:1, navy on silk 11.5:1, flare on navy 3.0:1, flare on
silk 3.8:1, silk on flare 3.8:1. So flare is for graphics and for the large glyph inside a
seal, and nothing else. Secondary text is silk at no less than 66% alpha on navy, or navy
at no less than 74% alpha on silk; both stay above 4.5:1.

- **Sheets.** Cases and process steps sit on silk sheets with rounded corners, laid on
  navy.
- **Seals.** A round flare disc with a silk glyph, tilted a few degrees and never
  perfectly aligned, with a thin double ring. One per case. The tilt is fixed per case,
  not random, so it does not change between renders. Under each seal, its meaning in
  small capitals, always visible. Kanji carry `lang="ja"`; the caption is the accessible
  name.
- **Type.** Shippori Mincho for the name, headings and seal glyphs. IBM Plex Sans for
  body. IBM Plex Mono, small, upper case and letter-spaced, for labels and chips. All
  self-hosted. Only the Japanese glyphs actually used are shipped.
- **Layout.** A centred content column with a maximum width of 1080px and side padding.
  Prose on case pages is capped near 68 characters per line. Below tablet width every
  grid collapses to one column and seals stay in place.
- **Motion.** One effect: a seal stamps itself once when its case first scrolls into view.
  Disabled under `prefers-reduced-motion`. Without JavaScript the seals are simply there.

### How it gets built

These are the designer's calls. The author handed over the how.

- Astro, static output, content in Markdown with typed front matter (content collections).
  Chosen because the site is content, ships no JavaScript by default, and is simple enough
  for the author to explain if asked about the site itself.
- Plain CSS with custom properties for the three colour tokens. No CSS framework.
- pnpm.
- Deployed by a GitHub Actions workflow to GitHub Pages.

### Deployment

The target repository already exists and is public. It holds a single placeholder README
on its default branch, and Pages currently builds from that branch. The new site replaces
that content and Pages switches to building from GitHub Actions. No force-push. Pushing
and switching the Pages source change a live public site, so each needs the author's
explicit go at the time.

### Verification

- The production build succeeds with zero, one and all cases published, and fails clearly
  when the hero or career content is missing.
- Nothing under `.private/` is tracked or staged.
- An automated accessibility check passes on every built page, and a manual keyboard pass
  reaches every link in a sensible order.
- No broken internal links.
- The private-name check passes.
- No request leaves the site's own origin at runtime.
- Home page reads correctly at 360px, 768px and 1440px wide, and with JavaScript off.

## Left to the builder

Exact Astro version and configuration, component breakdown, file layout, the front-matter
schema, the case page layout (with the author checkpoint above), how the development
server previews drafts, how fonts are subset and loaded, how the seal animation is implemented, the
accessibility and link-check tooling, favicon and social-preview image (a seal is the
obvious mark), page titles and descriptions, the 404 page design, and how the existing
repository history is joined without a force-push.

## Settled with the author after review

- The phonecam and transcriba repositories go public, so readers can open the specs and
  findings directly. Each goes public only after a scan of its full history finds no
  secrets, private data or client names. Their cases link to the repositories. The
  katazuke and lazyhabit repositories stay private for now; their cases carry no link.
- The contact section publishes the email address given above.

---
order: 4
name: lazyhabit
title: A habit tracker that behaves like a terminal
seal:
  glyph: 習
  caption: learn
stack:
  - Vue 3
  - Hono
  - SQLite
short:
  problem: I had a single-file, terminal-style habit tracker with a game layer, and wanted it as a real app I could sign in to from my phone, with my history carried over.
  calls: The game rules live once, in a framework-free package used by both the web app and the API, held to numbers fixed in my brief. One machine and SQLite, not Postgres.
  wrong: The first build seeded every account in UTC, so the day rolled over at 01:00 in Lisbon. In the backoffice, a review pass found that the account-deletion tests could not see a missing user filter.
  change: Test the import against a real prototype export instead of a synthetic one, and add the paging and cached counters the backoffice spec deferred.
---

## Problem

lazyhabit is a personal habit tracker that looks and behaves like a terminal: numbered rows, a command prompt, phosphor colour themes, and a game layer with xp, levels and achievements. It started as a working single-file prototype in plain JavaScript. I wanted the same behaviour as a real app: signed in, usable from my phone, with the prototype's history imported unchanged.

## Calls I made

### One rulebook, shared by the web app and the API

My brief to the agent fixed the stack ("decided — ask before changing") and put the game logic and command parser in a framework-free package, with no DOM, Node or database imports, shared by the Vue app and the API. It also gave a regression fixture: the nine default habits, all done, are worth 215 xp at level 2; undoing the 5-xp morning habit leaves 140. The agent made every API mutation load state, run a core action and write back the difference, so the rules have one implementation.

### One machine and SQLite

The brief allows exactly one machine, with SQLite on a volume and Litestream backups, and says to ask before adding a second machine or database. For cold starts, the handoff notes prefer keeping that one machine running:

> it's cheaper than a second machine and simpler than Postgres.

### The day belongs to the user's timezone, and the window stays narrow

The brief allowed toggling today only, in the user's own timezone, with a grace period for yesterday "may come later — not now". When offline ticks had to survive a sync after midnight, the offline-queue spec widened that to one hour past midnight and no further:

> One hour covers the reconnect case with margin without turning `/completions` into an arbitrary backdating endpoint

The cost it accepts: offline overnight, yesterday's ticks are dropped.

### Invites in the database, with a trust root outside it

Adding a user meant changing a deploy secret and restarting. The backoffice spec names what moving the allowlist into the database gives up:

> That env var is **why** the door is genuinely shut — no bug in any route can widen it, because application code cannot write it.

A separate admin address list in the environment became the root of trust. Admins see counts, not contents: the user list never selects habit names, and a test checks that none appear.

## What the first build got wrong

### The day rolled over at 01:00 (caught the day of the first deployment)

The brief said the timezone comes from the browser on first sign-in. The first build seeded every account with UTC and never sent the browser's zone, so the day rolled over at 01:00 in Lisbon. The fix, committed the same day as the first deployment, sends the zone when the app loads, stores it when the account is created, and adds a `tz` command to change it. The same class of bug came back in the backoffice: the user list computed every account's streak from the admin's own "today".

### Deletion tests that could not see a missing filter (caught by the review pass)

The first account-deletion build checked only that a second user's habits, completions and settings survived. The review found that a missing `user_id` filter on any other table, the user table included, would pass unnoticed. It also found the invite revoke running outside the deletion transaction, so a failure could leave an erased account with a live invite. The fix moved the revoke inside the transaction and extended the test. A second round covered the last untested table and proved, by failing the invite write itself, that the whole transaction rolls back.

### The plugin's own delete route stayed live (caught before merge)

The backoffice plan said deletion had to be ours, because the auth library's admin plugin cascades only sessions and accounts. Yet it disabled only the two impersonation routes. The plugin's `remove-user` stayed reachable by any admin: it would orphan six of our tables and skip the admin-address protection and the invite revoke. The fix disabled it, so deletion has one path, and the project notes now list all fifteen plugin routes, three disabled and twelve live.

## What I'd change

- The import test uses a synthetic export, because no real one is in the repository; the handoff asked for a real one. I would keep an anonymised real export as a fixture.
- The backoffice spec says the user list costs O(users × log entries) and "needs pagination and cached counters before this is a product."
- Twelve plugin admin routes are live with no screen using them. I would disable everything unused.
- The roadmap puts backups, rate limits, terms and privacy before strangers' data. Nothing in the repository starts that slice yet.

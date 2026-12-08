---
order: 3
name: katazuke
title: Shared-house chores that actually finish
seal:
  glyph: 整
  caption: put in order
stack:
  - React Native
  - Hono
  - Postgres
short:
  problem: Chore lists in a shared house die because they never finish. I wanted cycles that close, so the work gets a visible end each day, week and month.
  calls: I chose a Book that shows missed cycles, not only successes, and hosting on fly.io, which ruled out Supabase. The app never compares or scores people.
  wrong: Undoing a completion could delete a seal the undone task had not helped earn. Google sign-in on a real phone reached the consent screen and then died.
  change: The API review traced half of its Important findings to gaps in the plan, not the code. I would write those rules into the plan up front and install on a phone earlier.
---

## Problem

Chore lists for a shared house die because they never end. katazuke groups chores by area of the house, and each task repeats daily, weekly or monthly. When every task in an area for a cadence is done, the area is sealed for that cycle and a stamp goes into the Book. The cycle gives the work a visible end without pretending the house is ever finished. The model is the goshuinchō, the book of temple stamps, and the seal on this site comes from here: the spec asks for a round red seal, slightly rotated, like a stamp struck by hand.

Constraints from the spec: Android first, used at home with no offline need, one to five people, one developer, no deadline.

## Calls I made

### The Book shows the misses

The brainstorm offered three versions of the Book: successes only, a full grid with empty circles for missed cycles, or successes plus a per-area streak. The agent recommended the streak. I chose the full grid, and the spec records it as my choice. The grid is areas against cycles, never people. The spec says:

> A grelha cruza áreas × ciclos, nunca pessoas × ciclos.

("The grid crosses areas × cycles, never people × cycles.") A gap says an area missed a week, not whose fault it was.

### No scores, no rankings

The spec lists becoming a tool for blame between housemates as a way the project fails even if it works. So the app does not compare, score or rank people, and the seal belongs to the house. API tests enforce it: the polling response may not contain "score", "points" or "ranking", and the Book may not contain user ids.

### fly.io, so my own backend

The spec records hosting on fly.io as my decision. That ruled out Supabase, the shortest path to a stamp on screen, because it does not run on fly.io and the two together would mean two dashboards and two bills. The build is a Hono API on a fly machine that sleeps when idle, with Postgres. The price is running it myself and writing sync by hand; sync is polling, which is enough at this scale.

### One tap closes a task

The rule that whoever claims a task owns it was mine. The spec makes claiming optional: one tap takes an open task straight to done and records who did it. Mandatory claims would cost an extra tap on every task, including ten-second ones.

## What the first build got wrong

### Two claims at once (caught by the review pass)

A claim is an insert keyed by task and cycle with `on conflict do nothing`; the loser re-reads the row to name the owner. The review pass found that the re-read could come back empty if the owner released the task in between. The fix retries once, then fails with a clear error. The same review found that a claim test called a helper inside the test, not the production function, and the next round found the rewritten test still never reached the re-read. Each test fix was confirmed by breaking the code on purpose and watching the test fail.

### Undo removed a seal it had not earned (caught before the API merge)

Undo deleted the current cycle's seal every time, without checking whether the area was still sealed afterwards. A task added after an area seals belongs to the next cycle but can still be completed and undone today. That undo took nothing from the sealed cycle, yet destroyed the stamp, with no way to earn it again. The first build had followed the plan, which said to delete the seal on undo. The fix re-checks the seal with the same function that granted it.

### Sign-in died on a real phone (caught on a real phone)

Running the app on a phone showed two failures no test covered. With the Google settings missing, as in every fresh checkout, the first screen was a red error box. Then sign-in reached Google's consent screen and stopped: the app asked Google to redirect to a scheme built from the Android package name, but the manifest declared only the short app scheme. The fix writes the package name once and uses it for package, bundle id and scheme. The commit says end-to-end sign-in was still unproven, because the confirming build was interrupted.

## What I'd change

The app plan records:

> The API's whole-branch review traced three of its six Important findings to silence in the plan rather than to implementation error.

One example: deleting an area did not end its tasks, so the Book showed endless misses for a deleted room. Rules for deletion, mid-cycle changes and input validation belong in the plan before the build.

The phone checks came in the last two commits, after every feature. I would install on a phone much earlier, and sign-in still needs proving end to end.

The spec admits that a scheduled job would fight machines that sleep, and that this was not considered when auto-stop was chosen. The plan avoided it: no job closes a cycle, and misses are worked out when the Book is read. I would check that kind of consequence before choosing the hosting setup.

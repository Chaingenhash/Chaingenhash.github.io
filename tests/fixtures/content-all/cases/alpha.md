---
order: 1
name: alpha
title: 'Fixture case alpha. Not real content.'
seal:
  glyph: 写
  caption: alpha seal
stack:
  - Fixture tag alpha one
  - Fixture tag two
  - Fixture tag three
metric: Fixture metric 42 ms
repo: https://example.com/fixture-alpha
short:
  problem: Fixture problem for case alpha. Not real content.
  calls: Fixture calls for case alpha. Not real content.
  wrong: Fixture first-build mistake for case alpha. Not real content.
  change: Fixture change for case alpha. Not real content.
---

## Problem

Fixture paragraph under "Problem" for case alpha, with [a fixture link](https://example.com/fixture-alpha-link) and `fixtureInlineCode()`. Not real content.

A second fixture paragraph with a long unbroken token `fixture.alpha.very.long.dotted.identifier.that.must.wrap.at.narrow.widths` and a bare URL https://example.com/fixture/alpha/a/very/long/path/that/must/wrap/at/narrow/widths. Not real content.

### Fixture sub-heading under Problem

- Fixture bullet one. Not real content.
- Fixture bullet two, a little longer so that it wraps onto a second line at narrow widths. Not real content.
- Fixture bullet three. Not real content.

## Calls I made

Fixture paragraph under "Calls I made" for case alpha. Not real content.

1. Fixture step one. Not real content.
2. Fixture step two, a little longer so that it wraps onto a second line at narrow widths. Not real content.
3. Fixture step three. Not real content.

| Fixture measure | Fixture value | Fixture conditions |
| --- | ---: | --- |
| Fixture start-up time | 42 ms | Fixture machine, warm cache. Not real content. |
| Fixture memory peak | 128 MB | Fixture machine, cold start, ten runs. Not real content. |

## What the first build got wrong

Fixture paragraph under "What the first build got wrong" for case alpha. Not real content.

> Fixture excerpt quoted from a fixture spec, with `fixtureCode` and [a fixture link](https://example.com/fixture-alpha-quote). Not real content.

> Fixture excerpt with a list, a rule and a table. Not real content.
>
> - Fixture quoted bullet one.
> - Fixture quoted bullet two.
>
> ***
>
> | Fixture key | Fixture value |
> | --- | --- |
> | Fixture row | 7 |

***

```ts
// Fixture code block. Not real content.
export function fixtureAlpha(input: string): string {
  return input.split('').reverse().join('') + ' fixture suffix that makes this line long enough to need wrapping';
}
```

## What I'd change

Fixture paragraph under "What I'd change" for case alpha. Not real content.

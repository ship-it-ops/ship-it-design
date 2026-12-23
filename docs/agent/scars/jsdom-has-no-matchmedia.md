---
type: scar
status: active
created: 2026-12-11
updated: 2026-12-11
summary: Adding a media query to a component? jsdom has no window.matchMedia, and this repository's tests hide that behind a stub in the test setup. Guard for a missing function and never call it for a component that did not ask…
paths: [packages/ui/src/patterns/Tabs/useMediaQuery.ts, packages/ui/src/test/setup.ts]
---

# A component that calls window.matchMedia while rendering breaks consumers whose tests run in jsdom

## What Happened

The vertical Tabs layout folds to a strip below a breakpoint, and the
orientation it gives Radix follows a media query. The first design called the
media-query hook on every render of every Tabs, since hooks cannot be
conditional, with "any query" when the Tabs did not fold.

A reviewer ran it in plain jsdom on 2026-12-11: `window.matchMedia` is
`undefined` there (jsdom 29), so an ordinary horizontal Tabs threw
"window.matchMedia is not a function". This repository's own tests never see
that, because `packages/ui/src/test/setup.ts` installs a stub when the function
is missing. No component in `packages/ui/src` had read `matchMedia` before.

## Tripwire

`window.matchMedia(` in a component or hook, reached on a code path that runs
for callers who did not opt in to anything responsive.

## Why It Hurt

It would have broken the test suites of applications that render a Tabs, on a
patch release, with nothing in this repository able to show it.

## What To Do Instead

`packages/ui/src/patterns/Tabs/useMediaQuery.ts` is the model: it takes
`query: string | null`, is built on `useSyncExternalStore` with a server
snapshot of `false`, and when the query is `null` or `matchMedia` is not a
function it subscribes to nothing and returns `false`. Tabs passes `null`
unless it is vertical with `collapseBelow`. Two tests keep it honest: a spy
shows `matchMedia` is never called for a Tabs that does not fold, and with the
function set to `undefined` a folding Tabs still renders.

Layout must not depend on the query at all (see
[[hydration-theme-mismatch]]): it comes from CSS, so the first paint is right,
and the query only decides what assistive technology and the arrow keys are
told.

---
type: scar
status: active
created: 2026-12-15
updated: 2026-12-15
summary: 'Hiding text with position: absolute and no top/left? With no positioned ancestor it sits where it would have been, on the page itself, so a layout that scrolls an inner area gets a scrollable document and slides into bl…'
paths: [packages/ui/src/components/VisuallyHidden/*]
---

# An absolute screen-reader-only box with no offsets can make the whole page scroll

## What happened

Checking the boards packages in Chrome, a list held near the bottom of the window slid out of view, and on the board docs page scrolling past the end of the content slid the whole page 3,393px into blank space. Other docs pages did not do it.

## Cause

`VisuallyHidden` was the usual "sr-only" pattern: `position: absolute`, 1px, clipped, with no `top` or `left`. An absolute box with no offsets is placed where it would have been in the flow, against its containing block: the nearest positioned ancestor, or the page itself when there is none. The docs site scrolls an inner `main` that is not positioned, so a `StatusRegion` far down that `main` was laid out far down the page, and the document grew to reach it (3,993px on the board page, 14,247px on the Mermaid page, the window's height on pages without one). The document could then scroll: wheel scrolling chained into it at the end of `main`, and dnd-kit auto-scrolled it during a drag.

## What to do

Pin the box: `top: 0` and `inset-inline-start: 0` (commit `699cfbc`). Use `inset-inline-start`, not `left`: with the `-1px` margin, `left: 0` sticks out one pixel on the scrollable side of a right-to-left scroller. `StatusRegion`, `DataState`'s announcements and the hidden labels in `Sidebar`, `DataTable`, `LoadingState`, `MoreFilters` and `TextLink` all use `VisuallyHidden`.

## How it was confirmed

In Chrome on the built docs, every new page's document height is the window's height after the change, scrolling past the end of `main` does nothing, and a held drag scrolls `main` within the room it had. The test in `VisuallyHidden.test.tsx` fails without the offsets.

## Tripwire

jsdom has no layout, so no component test sees this. Any new hidden element (Tailwind's `sr-only` has the same shape) inside an app that scrolls an inner area needs a positioned ancestor or offsets. Measure `document.documentElement.scrollHeight` against `innerHeight` on the page.

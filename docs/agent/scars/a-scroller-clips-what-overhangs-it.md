---
type: scar
status: active
created: 2026-12-11
updated: 2026-12-11
summary: Adding overflow-x-auto or overflow-hidden to something that holds focusable things? A focus ring is a shadow outside its box and gets clipped, a 1px overlap becomes a scrollbar, and a flex or grid item holding a scrolle…
paths: [packages/ui/src/patterns/Tabs/Tabs.tsx, packages/ui/src/components/Card/Card.tsx]
---

# overflow on an element clips rings and one-pixel overhangs, and a scroller inside a flex item cannot shrink

## What Happened

Three cases in one plan ([[component-behaviour-additions]], 2026-12-11), each
invisible to jsdom tests and found by a reviewer or in a browser.

1. **`overflow-x-auto` on the tab list.** The plan first put it on every
   horizontal `TabsList`. `overflow-x: auto` makes `overflow-y` compute to
   `auto` too. The tabs overlap the list's border by a pixel (`-mb-px`), so the
   list gained a 1px vertical scroll: `clientHeight` 32 against `scrollHeight`
   33, the active indicator thinned, and the focus ring (a 3px shadow outside
   the tab) was cut on three sides. Every existing Tabs would have changed.
2. **A scroller inside a flex item.** The folded strip scrolls inside a wrapper.
   When the Tabs root was itself a flex item (the docs preview centres examples
   with `flex`), its automatic minimum width was the width of all its tabs, so
   the root grew to 596px in a 159px container and nothing scrolled. `min-w-0`
   on the root fixed it.
3. **A ring drawn outside a child, on a parent with `overflow-hidden`.** The
   clickable Card drew its focus ring on an inner button. A caller's
   `overflow-hidden` on the card (common with an image) clipped the ring
   completely: a focused card showed nothing.

## Tripwire

`overflow-x-auto`, `overflow-hidden` or `overflow-clip` on, or around, an
element that holds focusable things or things that overlap its edge; a ring or
shadow drawn on a child and expected to show outside its parent.

## Why It Hurt

Each is a visible or accessibility regression that every unit test passed.

## What To Do Instead

- Put the scroller on a wrapper, not on the element whose children overhang it,
  and give the wrapper padding for the ring (`p-[3px]`) with a matching negative
  margin where the room must be given back.
- Give the nearest flex or grid item above a scroller `min-w-0`.
- Draw a focus ring on the element that might be clipped, not on a child:
  the Card puts it on its root with
  `has-[>[data-card-activator]:focus-visible]:ring-[3px]`.
- Check in a browser: `scrollHeight === clientHeight` on the scroller, Tab to
  the first and last item, and look at the ring.

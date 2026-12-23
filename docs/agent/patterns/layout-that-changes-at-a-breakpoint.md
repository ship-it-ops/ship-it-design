---
type: pattern
status: active
created: 2026-12-11
updated: 2026-12-11
summary: 'A component whose layout flips at a breakpoint the caller picks (vertical Tabs folding to a strip): put the choice in a data attribute on each part and style with one @custom-variant, so CSS alone draws the first paint…'
paths:
  [
    packages/ui/src/styles/globals.base.css,
    packages/ui/src/patterns/Tabs/Tabs.tsx,
    packages/ui/src/patterns/Tabs/useMediaQuery.ts,
  ]
---

# A component layout that changes at a breakpoint: a data attribute and one custom variant

## When to Use

A component has two layouts and the caller chooses the breakpoint at which it
switches, as `Tabs` does with `orientation="vertical"` and
`collapseBelow="sm" | "md" | "lg"`. A fixed breakpoint needs none of this: use
Tailwind's `md:` classes.

## Implementation

1. **One custom variant in the stylesheet.** `globals.base.css` defines
   `@custom-variant tabs-vertical` with four branches: the element's own
   `data-tabs-layout` is `vertical`, or it is `vertical-sm`, `vertical-md` or
   `vertical-lg` inside `@media (width >= 40rem | 48rem | 64rem)`. A class
   written `tabs-vertical:flex-row` then applies in all four cases, so the
   second layout's styles are written once, not once per breakpoint.
2. **The attribute on each part, not an ancestor.** The variant matches the
   element itself (`&[data-…]`). Every part reads the layout from context and
   writes the attribute on itself. A descendant selector would restyle a
   horizontal Tabs nested inside a vertical one.
3. **CSS draws, JavaScript only informs.** The layout comes from those classes,
   so the first paint is right at any width and on the server. A media query
   read through `useSyncExternalStore` (server snapshot `false`) decides only
   what Radix is told, so `aria-orientation` and the arrow keys match what is
   drawn.
4. **A part with no layout renders what it rendered before.** No attribute and
   no variant classes when the feature is not in use.

## Examples

`packages/ui/src/patterns/Tabs/Tabs.tsx` and
`packages/ui/src/styles/tabs-variant.test.ts`, which compiles the stylesheet
and checks each branch of the variant.

## Gotchas

- The hook must not touch `window.matchMedia` for a component that did not ask
  to fold, and must survive its absence: see [[jsdom-has-no-matchmedia]].
- Do not style from Radix's `data-orientation`: it changes after hydration when
  folding is in use, and the layout would jump.
- A strip that scrolls needs care: see [[a-scroller-clips-what-overhangs-it]].
- `tailwind-merge` keeps a `tabs-vertical:` class beside its base class, since
  the variants differ; the variant's selector is more specific, so it wins
  whatever the order.

## Related

- [[component-behaviour-additions]]: the plan that introduced it
- [[hydration-theme-mismatch]]: why nothing reads the viewport while rendering

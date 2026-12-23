---
type: scar
status: active
created: 2026-12-14
updated: 2026-12-14
summary: Hiding something until focus (a skip link)? `sr-only focus:not-sr-only` sets position static and padding 0 on focus, beating `fixed` and `px-*`. Use `not-focus:sr-only` and keep position and padding always on.
paths: [packages/ui/src/patterns/SkipLink/*, packages/ui/src/styles/skip-link.test.ts]
---

# focus:not-sr-only strips the position and padding of the element it reveals

## What happened

The first design for `SkipLink` (2026-12-13) used the usual recipe: `sr-only focus:not-sr-only` plus `fixed`, an offset and padding, so the link would appear as a pill in the corner when focused. A design challenge compiled those classes against this repository's stylesheet with Tailwind 4.3.3 before any code was written.

`focus:not-sr-only` compiles to a rule that sets `position: static; padding: 0; margin: 0`, among others, under `:focus`. That rule is more specific than the plain `fixed` and `px-3 py-2` utilities, so it wins. The focused link would have dropped into the page's flow with no padding and pushed the layout sideways.

No jsdom test can see this: the classes are all present, and jsdom applies no stylesheet.

## What to do

- Use `not-focus:sr-only` for the hiding. It compiles to `.not-focus\:sr-only:not(:focus)`, so the hiding applies only while the element is not focused, and nothing is undone on focus.
- Keep the position, offsets, padding and look as plain utilities that always apply.
- Pin it with a compile test, as `packages/ui/src/styles/skip-link.test.ts` does: it takes the classes the component really renders (`renderToStaticMarkup`) and compiles them against `globals.base.css`. It checks that no rule that applies only under `:focus` sets `position` or `padding`.

## Related

This is the same kind of failure as [[tailwind-theme-key-without-namespace-is-silent]]: a class that is written correctly and does the wrong thing, with no error.

---
type: pattern
status: active
created: 2026-12-12
updated: 2026-12-12
summary: For one to N columns by an element's own width, use an auto-fill grid with a min() and max() floor on the element itself; a container query needs a wrapper that collapses in a popover or a centred column
paths: [packages/ui/src/components/DescriptionList/*]
---

# Columns that follow an element own width use an intrinsic grid, not a container query

## The pattern

`DescriptionList` (`packages/ui/src/components/DescriptionList`) takes
`columns`, the most columns it may use, and uses fewer when it is narrow. It
does that with one inline style on the `dl`, built by
`descriptionListColumns(columns, minItemWidth)` in
`description-list-columns.ts`:

```text
repeat(auto-fill, minmax(min(100%, max(MIN, calc((100% - GAPS) / N))), 1fr))
```

Read from the inside: a column is at least the larger of the minimum width and
an equal share of the row once the gaps are taken out, so there are never more
than N; it is never wider than the element (`min(100%, …)`), so a narrow
element has one column and no overflow; `auto-fill` drops a column whenever the
minimum no longer fits. Checked in a browser on 2026-12-12: 4, 3, 2 and 1
columns at 610, 500, 380 and 200px with `minItemWidth="7rem"`, never
overflowing.

`PageHeader` gets the same effect for two parts with a wrapping flex row: the
title block is `grow basis-[20rem] min-w-0`, the actions `shrink-0 max-w-full`.

## Why not a container query

`@container` gives an element inline-size containment, and a contained element
has no intrinsic width. Inside a parent that sizes to its content (a popover, a
centred flex column, a flex item that does not grow, an auto-width table cell)
the wrapper collapses. jsdom cannot see it. `packages/shipit/src/marketing/PricingCard.tsx`
puts `@container` and an `@sm:` class on the same element, where the class can
never respond; that was noticed by the design challenge of plan
[[page-states-links-and-page-header]] and not fixed.

## Limits

- In a parent that sizes to its content, the grid is one column as wide as its
  longest item, because a percentage has nothing to resolve against. Give the
  parent a width to get more (the docs' popover example uses `w-[24rem]`).
- The helper is kept out of the package's exports: it lives in its own file,
  which the folder's `index.ts` does not re-export, and the test imports it
  directly.
- No test can see layout. The style string is tested; the columns were checked
  in a browser.

## Related

- [[page-states-links-and-page-header]]: the plan that introduced it
- [[layout-that-changes-at-a-breakpoint]]: the pattern for a breakpoint the caller picks

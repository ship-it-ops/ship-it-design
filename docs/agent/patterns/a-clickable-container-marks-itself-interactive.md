---
type: pattern
status: active
created: 2026-12-13
updated: 2026-12-13
summary: A component whose root passes clicks to a control inside it puts data-interactive on its root when it has a control, so an outer clickable thing leaves its clicks alone and a plain one nested inside still forwards.
paths:
  [
    packages/ui/src/utils/forward-click.ts,
    packages/ui/src/utils/interactive-target.ts,
    packages/ui/src/patterns/RecordCard/*,
    packages/ui/src/patterns/RecordRow/*,
  ]
---

# A clickable container marks itself data-interactive

## The pattern

`RecordCard` and `RecordRow` make their title the one control: a link or a button. Their root's `onClick` passes any other click to it through `forwardClickToControl` (`packages/ui/src/utils/forward-click.ts`). `DataTable` rows do the same for their row link.

When a record has a control, its root carries `data-interactive=""`. `clickStartedOnInteractive` (`packages/ui/src/utils/interactive-target.ts`) treats any element with `data-interactive` inside a container as a control of its own, and never counts the container's own root. As a result:

- an outer record, a `Card` with `onClick` and a `DataTable` row with `rowHref` all leave a click inside a nested record alone, so one click goes to one place;
- a record with no control does not carry the attribute, so a click inside it reaches the outer record's control;
- a record's own clicks still reach its own title.

## Why not a "same kind" selector

The first version passed `within: '[data-record]'` to the helper, so a record ignored clicks that belonged to a nested record. The whole-change review found two problems with it:

- It only knew about records, so a record inside a `Card` or a table row still made one click do two things.
- It treated a plain record (no control) as one that handles its own click, so clicking it did nothing.

The option was removed (fix commit `d955a13`).

## When you add another container like this

- Put `data-interactive` on its root only while it has a control.
- Find the control with a selector and pass clicks to it with `forwardClickToControl`.
- `Card.tsx` does not mark itself. A clickable `Card` placed inside a clickable record must be given `data-interactive` by the caller; `Card` passes it to its root. The record-card docs say so.

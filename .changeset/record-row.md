---
'@ship-it-ui/ui': patch
---

Adds `RecordRow`, which shows one record, such as a service, an invoice or a person, as a row in a
list: a leading `media`, a `title` with an optional `subtitle`, a `status`, trailing `meta` (a date
or an amount) and `actions`. The title is the record's one control: a link with `href`, rendered
through the app's `LinkProvider`, or a button with `onClick`, never both; either may be `undefined`,
which leaves a plain row. A click anywhere else on the row is passed to the title, except a click on
an action or another control, a modified click and one that ends a text selection. A row with a link
or a button handles its own click inside a `RecordCard`, a clickable `Card` or a linked `DataTable`
row. The title is a heading only when `titleAs` gives it a level.
`current` marks the record the user is looking at, with `aria-current` on the title, or on the row
when it has no control, the selected-row background and an accent bar at the row's start.

`titleLines` (`1` by default, `2`, `3` or `'all'`) sets how many lines the title may take before it
is cut off with an ellipsis.

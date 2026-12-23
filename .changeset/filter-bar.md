---
'@ship-it-ui/ui': patch
---

Adds `FilterBar`, the row of filters above a list or a table. It lays out the
controls you pass as children in a row that wraps on a narrow screen and caps
each control at its own width, puts `actions` (a view switch, a columns menu) at
the far end, and is a `search` landmark named by `label` (default `'Filters'`).
The page keeps the filter values; the bar holds none.

`onReset` adds a Reset button (label `resetLabel`, default `'Reset'`) that stays
in the page while `onReset` is given. With `activeCount={0}` it is
`aria-disabled` and ignores a click but keeps its focus, so pressing it, which
brings the count to zero, does not drop the keyboard user's focus. `resetRef`
is a ref to the Reset button, for a page that moves focus to it, for example
after the last active-filter tag is removed.

`status` shows a short line under the row, such as "24 results", that is also a
polite status region: a screen reader reads it when it changes. Pass it from the
first render, an empty string before there is a count, and debounce the search
so the count is not read on every keystroke.

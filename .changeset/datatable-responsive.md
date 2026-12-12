---
'@ship-it-ui/ui': patch
---

`DataTable` columns take `hideBelow` (`'sm'`, `'md'`, `'lg'` or `'xl'`): the
column's header cell and every body cell are hidden below that breakpoint, with
CSS only, so a table with many columns can fit a small screen.

A hidden header cannot be clicked to sort, so the new `DataTableSortSelect`
sorts the table from outside it: a select of the sortable columns, with a
"Default order" choice that clears the sort, and a button that flips the
direction. Pass it the table's `columns`, and the same controlled `sort` and
`onSortChange` as the table, and show it where the headers are hidden, for
example with `className="md:hidden"`. Its `label` and `unsortedLabel` change
the select's accessible name and the default-order label. Existing tables are
unchanged.

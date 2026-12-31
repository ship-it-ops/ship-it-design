---
'@ship-it-ui/ui': patch
---

`DataTable` takes `sortSelect`, which shows a sort control above the table while a sortable column is hidden by its `hideBelow`, so the table can still be sorted by it on a small screen. It uses the table's own sort state, controlled or not, and is not rendered when no sortable column has `hideBelow`.

A column takes two new fields for that control and for a `DataTableSortSelect` you place yourself. `label` names a column whose `header` is not a string. `sortLabels`, such as `{ asc: 'Oldest first', desc: 'Newest first' }`, lists the column as two options, one per direction.

Without the new prop and fields, a table and a `DataTableSortSelect` look and work as before.

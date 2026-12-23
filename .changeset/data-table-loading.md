---
'@ship-it-ui/ui': patch
'@ship-it-ui/shipit': patch
---

`DataTable` takes `loading` for rows that are still on their way. While it is
true the table keeps its header and shows placeholder rows under it, in place of
its rows and its empty state, even when `data` still holds rows; its select-all
checkbox is disabled, unchecked and does nothing; and the table has
`aria-busy="true"`. `loadingRows` sets how many placeholder rows show (default
5), and `loadingLabel` (default `'Reading your world.'`) is read by assistive
technology in the first placeholder row: in the selection cell when the table
is selectable, otherwise in the first column that is not hidden below a
breakpoint (the first column when every column is). The table does not
announce loading itself; put it inside a `DataState` for that. A table without
`loading` is unchanged.

`EntityTable` passes every `DataTable` prop on, so it takes `loading`,
`loadingRows` and `loadingLabel` too.

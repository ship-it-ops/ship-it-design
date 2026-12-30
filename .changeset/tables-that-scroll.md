---
'@ship-it-ui/ui': patch
---

`DataTable` takes `overflow="scroll"`, which puts the table in a box that scrolls sideways, so a table wider than its place no longer widens the page. `scrollerClassName` gives the box classes, such as a `max-h-*` for a table with a `stickyHeader`. `ref` and `className` stay on the `<table>`; give it a `min-w-*` class so that its cells keep their width.

While the box overflows and holds nothing that takes focus, Tab stops on it, so that the table can be scrolled by keyboard. It is then a `group` named by the table's `caption`, or "Table" without one.

Without `overflow="scroll"` a table is unchanged.

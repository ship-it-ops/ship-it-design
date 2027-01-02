---
'@ship-it-ui/ui': patch
---

A `DataTable` column takes `align: 'start'` and `align: 'end'`, which follow the reading direction, and a column with no `align` is now `start` where it was `left`. `ComparisonTable` takes `headerAlign="start"`, and its default is now `start` where it was `left`. On a left-to-right page the start is the left, so a table with neither set looks as it did. `'left'` and `'right'` always mean that side, in either direction.

Behaviour change: on a right-to-left page, a `DataTable` column with no `align` starts at the right: its header, its cells and its placeholder bars while `loading`. A column with `align: 'left'` or `align: 'right'` does not move, so write `align: 'end'` for numbers that should follow the direction. The placeholder bar of an `align: 'left'` column sits on the left, where its text will be.

The sort mark of a header is drawn before the text when the column ends at the end of the line, so that the header ends where its numbers end: with `align: 'end'`, and on a right-to-left page with `align: 'left'` where it was `align: 'right'`. The table takes the direction from the `DirectionProvider` around it, else from `dir` on `<html>`. In a `flush` table, the tap area of the last sort button follows the direction of the table itself, so it stays inside a left-to-right table on a right-to-left page.

In a `ComparisonTable` with no `headerAlign`, the option columns start at the right on a right-to-left page, and the feature names and group headings do whatever `headerAlign` is.

Behaviour change: the type of a column's `align` has two more members, `'start'` and `'end'`, and the type of `headerAlign` has one more, `'start'`. An app that builds a `Record` keyed by either type adds the new members.

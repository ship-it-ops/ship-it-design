---
'@ship-it-ui/ui': patch
---

`DataTable` takes `onRowOpen`, for rows that open a drawer or a dialog. It is called with the row for a click anywhere in it, or for the button that the row's main cell becomes, which keyboard and screen reader users reach with Tab. `rowLinkColumn` chooses that cell, as it does for `rowHref`. A click on the selection cell or on a control in a cell does not open the row. An overlay opened this way returns focus to the row's button when it closes.

Use `rowHref` when the record has an address. With both, `rowHref` wins and the table warns in development. A table without `onRowOpen` is unchanged.

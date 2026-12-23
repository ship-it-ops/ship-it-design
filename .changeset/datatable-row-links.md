---
'@ship-it-ui/ui': patch
---

`DataTable` rows can lead to their records. Pass `rowHref`, which returns a
row's address or `undefined`, and for each row with an address one cell's
content becomes a real link, rendered with `Anchor` so an app's `LinkProvider`
routes it, and a mouse click anywhere else in the row follows that link. A click
on the selection cell, on a control in a cell, on something a cell renders in a
portal, with a modifier key, or that ends a text selection does not. Keyboard
users reach the link with Tab; the row keeps its native table semantics.

`rowLinkColumn` names the column that holds the links, by `key`. By default it is
the first column without `hideBelow`, or the first column when every column has
one. The column must show text, which names the link, and must not render a link
of its own; a row whose link cell is blank gets no link and is not clickable. In
development the table warns when every column has `hideBelow`, when
`rowLinkColumn` names no column or a column with `hideBelow`, when a row's link
contains another link, and when one shows no text. A table without `rowHref` is
unchanged.

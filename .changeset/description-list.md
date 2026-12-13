---
'@ship-it-ui/ui': patch
---

`DescriptionList` and `DescriptionItem` show label and value pairs, such as the facts about a
record ("Status: Active", "Owner: Ada"), as a `<dl>` whose items are each a `<div>` holding a
`<dt>` and a `<dd>`. `columns` (1 to 4) is the most columns the list may use: it follows its own
width, not the window's, and drops to fewer columns when a column would be narrower than
`minItemWidth`, so it keeps a usable width in a page, a card or a popover. `layout="inline"` puts
each term beside its value instead of above it, `span="full"` makes an item take the whole row,
and a value that is `null`, `undefined`, `false` or `''` shows `empty`, a dash by default.

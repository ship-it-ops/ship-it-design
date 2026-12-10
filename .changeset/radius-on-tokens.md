---
'@ship-it-ui/ui': patch
'@ship-it-ui/shipit': patch
'@ship-it-ui/graph-editor': patch
---

Components that set their corner radius with a literal now use the radius
tokens, so a radius override reaches them: Button, IconButton, Pagination,
SegmentedControl, InlineEdit, ReviewCard, TabBar, GraphNode and the graph
editor's node shell.

Visible changes at the default tokens: small and large buttons and icon
buttons, pagination items and segmented-control items are 1px rounder; the
inline-edit field is 1px rounder. Everything else keeps its radius.

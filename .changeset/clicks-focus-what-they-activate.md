---
'@ship-it-ui/ui': patch
---

Behaviour change: a mouse click or a tap on a clickable `Card`, a clickable `RecordCard` or `RecordRow`, or a `DataTable` row that opens something now focuses its button or link, without drawing a ring, so a dialog opened that way returns focus there and Enter or Space afterwards acts on that control. A click on a `DataTable` row with `onRowOpen` no longer draws a ring around its button. A handler that moves focus itself still wins, because it runs after.

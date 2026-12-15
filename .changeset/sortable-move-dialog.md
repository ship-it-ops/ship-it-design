---
'@ship-it-ui/boards': patch
---

`SortableList` and `Board`: "Move to…", the last item of an item's move menu, opens a dialog where its exact place is typed: a position, and on a board a column. "Move" reports the move once, as the menu does, through `onReorder` or `onMove`; "Cancel" and Escape report nothing, and focus returns to the item's handle. Its words can be replaced through `labels` (`moveTo`, `dialogTitle`, `column`, `position`, `positionHint`, `submit`, `cancel`).

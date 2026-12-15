---
'@ship-it-ui/boards': patch
---

Add `SortableList`, a list whose rows a person can put in order by dragging a row's handle, or from the handle's menu ("Move up", "Move down", "Move to top", "Move to bottom") with a keyboard or a screen reader. The list is controlled: `onReorder(ids, move)` reports each move with the new order and the item's new neighbours, and may return `false` to refuse it. After a drop the list keeps the row where it was dropped while the caller saves, and announces whether each move was made, not made or put back; `onAnnounce` lets a page show the same sentence. `readOnly`, `empty`, `itemClassName` and `labels` cover a list that cannot be reordered now, no items, row styling and other wording.

---
'@ship-it-ui/boards': patch
---

Fixes in `SortableList` and `Board`:

- A drop is no longer cancelled when the page, or any container the list or board is in, scrolls during the drag: the drop is judged from where the pointer really is. The board no longer scrolls up and down itself, so a drag cannot scroll its columns inside it.
- A card held over the lower half of a card in another column now lands after it, judged from the dragged card's middle.
- "Was put back" is said only when an item is back between the items it left, not when other moves bring it back to its old position.
- A menu move that goes unanswered no longer undoes a drop that is still waiting.
- When a card is put back into another column, or announced as not moved, focus stays on its handle if it was there.
- The highlighted item of the move menu shows a ring in the focus colour.
- Below the medium breakpoint, board columns are 85% of the board's width rather than the screen's, so the first column is in view in a narrow board beside a sidebar.
- `BoardCardState`, the type of `renderCard`'s second argument, and `CardPosition`, the type the board's label functions take, are exported.

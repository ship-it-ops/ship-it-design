---
'@ship-it-ui/boards': patch
---

Fixes in `SortableList` and `Board`:

- A drop is no longer cancelled when the page, or any container the list or board is in, scrolls during the drag: the drop is judged from where the pointer really is. During a drag, neither the board nor anything around the list or board scrolls further than it could when the drag began, so the rows, cards and columns stay in view while an item is held at an edge; the board does not scroll up and down.
- On entering another column, a card held over the lower half of the first card it meets, judged from the dragged card's middle, goes after that card, and over the upper half before it; from then on the usual sorting applies, and the card always lands where it is shown.
- "Was put back" is said only when an item is back between the items it left and nobody has moved another item to or from beside it since: not when other moves bring it back to its old position or between its old neighbours.
- A menu move that goes unanswered no longer undoes a drop that is still waiting.
- When an item is put back, or announced as not moved, after a change of the data, a refusal or 10 seconds without an answer, focus goes back to its handle if the handle had it and the person has not taken focus elsewhere since, such as by clicking plain text.
- The highlighted item of the move menu shows a ring in the focus colour.
- Below the medium breakpoint, board columns are 85% of the board's width rather than the screen's, so the first column is in view in a narrow board beside a sidebar.
- `BoardCardState`, the type of `renderCard`'s second argument, and `CardPosition`, the type the board's label functions take, are exported.

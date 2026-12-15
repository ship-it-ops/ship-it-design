---
'@ship-it-ui/boards': patch
---

Add `Board`, a board of columns whose cards a person moves by dragging a card's handle, or from the handle's menu with a keyboard or a screen reader: within a column, to another column, or into an empty one. A column with `acceptsDrop: false` refuses cards from other columns, while its own cards can still leave it. The board is controlled: each move is reported once through `onMove` with both columns, the new index and the card's new neighbours, and may be refused by returning `false`. After a drop the board keeps the card where it was dropped while the caller saves, and announces each move once the data shows it, or that it was not moved or was put back; `onAnnounce` lets a page show the same sentence. `header`, `lead`, `footer` and `empty` fill each column, `columnHeadingAs` sets the level of its heading, and `readOnly` shows the cards without handles.

---
'@ship-it-ui/boards': patch
---

`Board` takes `canMove(item, toColumn)`, which refuses moves card by card. A column it refuses is closed to that card: a drag passes over it, and the card's menu and its "Move to…" dialog leave it out. A move it refuses only as it is made, since the answer changed, is announced as not moved. For the column the card is in, `false` keeps the card at its place there; it can still leave.

`BoardColumn` takes `reorderable`. With `reorderable: false`, the column's cards keep their order, by dragging and from the menu, and nothing moves aside while one is dragged over the others. They can still leave the column, and a card from another column enters where it is dropped.

A board that uses neither works as before.

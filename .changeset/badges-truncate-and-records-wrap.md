---
'@ship-it-ui/ui': patch
---

`Badge` takes `truncate`, which cuts a label that does not fit with an ellipsis instead of letting the badge run past its container. The container has to limit the width; in a table cell, give the badge a `max-w-*` class.

`RecordRow` and `RecordCard` take `wrap`. In a narrow row or card, the status, the meta text of a row and the actions then drop to another line, the last one first, so the title keeps a readable width. The actions stay at the end of their line.

---
'@ship-it-ui/ui': patch
---

`Tag` and `Chip` take `removeLabel`, the whole accessible name of the remove
button that `onRemove` renders. Give it for a tag whose content is not plain
text, or to put the words in another order or language.

Changes in behaviour:

- The remove button of a tag or chip whose content is text, or text with values
  in it, is now named "Remove" followed by that text (`Remove Status: Active`),
  so each button in a row of filter tags says which filter it removes. A tag
  whose content is an element keeps the name "Remove". Code that finds the
  button by the exact name "Remove" must use the new name.
- The remove button shows a focus ring when it has keyboard focus. The ring
  also shows in forced-colours mode (such as Windows High Contrast), drawn
  there as an outline in a system colour.

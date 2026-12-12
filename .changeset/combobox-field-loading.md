---
'@ship-it-ui/ui': patch
---

`Combobox` takes `aria-describedby`, `aria-invalid` and `aria-labelledby` and
puts them on its input, so it works inside `Field`: the label names it and the
hint or error describes it. When `aria-labelledby` is given it also names the
listbox, in place of the "Suggestions" fallback.

`Combobox` also takes `loading` and `loadingText` (default `'Loading…'`) for
options that arrive from a request. While `loading` is true the open list
shows a row with the loading text in place of the "No matches" row, and
options already given still show. A visually hidden status region, mounted for
as long as the Combobox is, announces the loading text while the list is open
("Loading" when `loadingText` is not a string); options that load while the
list is closed, such as when the page mounts, are not announced.

Change in behaviour: keys reach the list only while it is open. On a closed
list, Home and End move the caret in the input, and Enter is left to the
browser (it no longer picks the hidden highlighted option, and it submits an
enclosing form). ArrowDown opens the list with its first option highlighted
(it used to open on the second) and ArrowUp opens it with its last option
highlighted, as the WAI-ARIA combobox pattern has it, wherever the highlight
was when the list closed.

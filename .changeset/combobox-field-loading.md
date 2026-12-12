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
as long as the Combobox is, announces the loading text ("Loading" when
`loadingText` is not a string).

Change in behaviour: keys reach the list only while it is open. On a closed
list, Home and End move the caret in the input, Enter is left to the browser
(it no longer picks the hidden highlighted option, and it submits an enclosing
form), and ArrowDown or ArrowUp only opens the list, without also moving the
highlight, so the list opens on its first option instead of the second
(ArrowDown) or the last (ArrowUp).

---
'@ship-it-ui/ui': patch
---

Combobox shows the label of its selected option: a controlled `value` now shows its label and the box follows it when it changes. The label of a picked option stays when `options` no longer hold that option. An option whose `label` is not a string can give the text to show as `textValue`.

Behaviour change: typing in a Combobox no longer clears the selection or calls `onValueChange('')`; emptying the box does.

Behaviour change: after a pick a Combobox's `query` is `''`, where it was the picked label, and `onQueryChange('')` fires when a search ends and the box goes back to showing a label.

Behaviour change: Escape, a press outside a Combobox or leaving its box restores the selected option's label.

Behaviour change: a form submitted while the user types in a named Combobox submits the current selection, where it submitted an empty string.

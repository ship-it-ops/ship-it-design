---
'@ship-it-ui/ui': patch
---

Behaviour change: a Combobox shows the label of its selected option. An app that already passes `value` now sees that label in the box, and the box follows `value` when it changes.

The label stays when `options` no longer hold the selected option. An option whose `label` is not a string can give the text to show as `textValue`.

Behaviour change: while a Combobox can show a label and the user is not typing, the box ignores a controlled `query`, and the list is not filtered by it.

Behaviour change: when a Combobox has both `defaultValue` and `defaultQuery`, the box starts with the label of `defaultValue`, where it started with `defaultQuery`.

Behaviour change: typing in a Combobox no longer clears a selection whose label the box can show, and no longer calls `onValueChange('')`. Emptying the box does both. A selection with no text to show is still cleared as soon as the user types. That is an option with a JSX `label` and no `textValue`, or a `value` whose option was never in `options`.

Behaviour change: after a pick a Combobox's `query` is `''`, where it was the picked label. `onQueryChange('')` fires when a search ends and the box goes back to showing a label.

Behaviour change: Escape, a press outside a Combobox or leaving its box restores the selected option's label.

Behaviour change: a form submitted while the user types in a named Combobox submits the current selection, where it submitted an empty string. A selection with no text to show is cleared by typing, so the form still submits an empty string for it.

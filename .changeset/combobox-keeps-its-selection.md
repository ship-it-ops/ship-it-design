---
'@ship-it-ui/ui': patch
---

Behaviour change: a Combobox shows the label of its selected option. An app that already passes `value` now sees that label in the box, and the box follows `value` when it changes.

The label stays when `options` no longer hold the selected option. An option whose `label` is not a string can give the text to show as `textValue`.

Behaviour change: while a Combobox has a selection and the user is not typing, the box ignores a controlled `query`, and the list is not filtered by it.

Behaviour change: when a Combobox has both `defaultValue` and `defaultQuery`, the box starts with the label of `defaultValue`, where it started with `defaultQuery`.

Behaviour change: typing in a Combobox no longer clears its selection, and no longer calls `onValueChange('')`. Emptying the box does both.

Behaviour change: after a pick a Combobox's `query` is `''`, where it was the picked label. `onQueryChange('')` fires when a search ends.

Behaviour change: when a search ends in a pick, a Combobox calls `onQueryChange` before `onValueChange`, where it called `onValueChange` first.

Behaviour change: typed text that was not picked no longer stays in a Combobox's box. When the user leaves the box, presses outside it or submits its form, text that is the label of exactly one enabled option, ignoring case and spaces around it, picks that option and calls `onValueChange`. Any other text is removed: the selected option's label comes back, or the box is empty when nothing is selected. An app that kept free text in the box will see it removed. On a touch screen a tap outside does this, and a swipe that scrolls the page only closes the list.

Behaviour change: Escape in a Combobox removes typed text that was not picked. The selected option's label comes back, or the box is empty when nothing is selected.

Behaviour change: a selection with no label to show as text shows its raw `value` in the box, where the box was empty or kept the typed text. That is an option with a JSX `label` and no `textValue`, or a `value` whose option was never in `options`.

Behaviour change: an app that passes a saved id as `value` before its options arrive shows that id in the box until they do. To avoid this, include the saved option, with its label, in `options` from the start.

Behaviour change: a form submitted while the user types in a named Combobox submits what the box shows once the typed text is settled: the option the text names, else the current selection. It submitted an empty string. This holds for every Combobox in the form. `form.submit()` fires no `submit` event, so it submits the current selection and leaves the typed text; use `form.requestSubmit()`.

Behaviour change: a form submitted with `form.requestSubmit()` in the handler that changes a Combobox's selection, such as `onValueChange`, submits the new value, where it submitted the old one. Set your own state before the call. A `value` that is applied later, from a timer, a transition or a request, is not waited for: the form submits the value it had.

Behaviour change: a form that submits itself on every change event settles a Combobox's typed text at each keystroke, so the user cannot type a search. Submit from `onValueChange` instead.

Behaviour change: calling `form.requestSubmit()` inside a React effect, in a form with a Combobox, makes React log an error about `flushSync` in development. Typed text is then settled just after the form is sent, so the form carries the earlier value. Call it from an event handler.

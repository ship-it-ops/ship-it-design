---
'@ship-it-ui/ui': patch
---

`Checkbox` and `Switch` bind to the `Field` around them. One without a name of its own takes the field's label, and pressing the label toggles it. One with its own words, from `label`, `aria-label` or `aria-labelledby`, keeps its own id, so a field can hold several; for a set, use `<Field group>`. `useFieldControl` takes the kind `'choice'` for a control of your own that works this way.

Behaviour change: a `Checkbox` or `Switch` in a `Field` is now announced with the field's label, hint, error and required mark, and has a red border when the field has an error, also when it shares the field with another control. An `id` of its own that is not the field's keeps it out.

Behaviour change: a `Checkbox` or `Switch` in a `Field` whose words are in a `<label>` wrapped around it takes the field's id, which an `Input` beside it had before. Give it the `label` prop or an `id` of its own.

Behaviour change: `aria-invalid` on a `Checkbox` or `Switch` draws the red border, inside a `Field` or not.

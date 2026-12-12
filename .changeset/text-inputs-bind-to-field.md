---
'@ship-it-ui/ui': patch
---

`Input`, `Textarea`, `SearchInput` and `NumberInput` now bind to a `Field` as
plain children, with no render prop:
`<Field label="Email" error="Required"><Input /></Field>`. Each takes the
field's id, so its label names it, is described by its hint and error, and is
marked invalid and required from the field. The control's own props still
win. A `NumberInput`'s stepper buttons point their `aria-controls` at the id
the input takes.

Changes in behaviour:

- Each of the four shows its error colour whenever it is `aria-invalid`: inside
  a `Field` with an error, or when the caller sets `aria-invalid`. Before,
  `aria-invalid` alone drew nothing, and `SearchInput` and `NumberInput` had no
  error colour at all.
- In a `Field` with `required`, the control is announced as required
  (`aria-required`).
- A `SearchInput` in a `Field` with a label is named by the label; before, the
  name it gave itself from its placeholder overrode the label. Outside a
  `Field`, or in one without a label, it is still named by its placeholder (or
  "Search") unless it has an `aria-label` or `aria-labelledby` of its own.
- An `Input` or `Textarea` with its own `error` inside a `Field` is now
  announced as invalid, even when the field has no error. Before, a render prop
  that spread the field's `aria-invalid` onto it erased the one `error` set.

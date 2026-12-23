---
'@ship-it-ui/ui': patch
---

`Select` and `Combobox` now bind to a `Field` as plain children, with no render
prop: `<Field label="Status" error="Choose one"><Select options={…} /></Field>`.
Each takes the field's id, so its label names it, is described by its hint and
error, and is marked invalid and required from the field. The control's own
props still win. For `Select` it is the trigger that binds, so a hand-composed
`SelectRoot` with a `SelectTrigger` inside a `Field` binds too. A
`PhoneInput`'s country select stays out of the field around it, which binds
the number input.

Changes in behaviour:

- `Select` (and `SelectTrigger`) and `Combobox` show the error colour whenever
  they are `aria-invalid`: inside a `Field` with an error, or when the caller
  sets `aria-invalid`. Before, neither had an error colour. An invalid select
  keeps the error colour while it is open.
- In a `Field` with `required`, the control is announced as required
  (`aria-required`). A `Select` given `required` of its own is still announced
  as required inside a `Field` that is not.

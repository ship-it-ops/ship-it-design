---
'@ship-it-ui/ui': patch
---

A control can now be a plain child of `Field`, as well as a render prop. The
field publishes its control id, label, hint and error ids, and its invalid and
required state on a context, and a control that binds picks them up by itself:
its id, `aria-describedby`, `aria-invalid` and `aria-required`, and, for a
trigger or a group, `aria-labelledby` pointing at the label. The control's own
props always win. A render prop works as before and still receives `id`,
`aria-describedby` and `aria-invalid`; under a render prop only the control
those props were spread onto binds.

- `useFieldControl(props, kind)` lets a custom control bind: pass the control's
  own `id` and ARIA props, and spread the returned `controlProps` onto the
  element. `kind` is `'input'` (named by the field's `<label for>`, the
  default), `'button'` or `'group'` (named through `aria-labelledby`). Outside
  a `Field`, or with an `id` of its own that is not the field's, the control is
  left alone.
- `controlId` sets the id the control takes, for a caller who needs a
  particular one. An `id` on `Field` still goes to its wrapper `div`.
- `group` is for a control that is itself a group, such as a radio group: the
  label is rendered as a `<span>`, which the control names itself by.
- In development, a field logs a warning when two controls bind to it, when it
  has a label but no control bound (a plain child such as a native `<input>`
  does not bind), and when a group control is bound to a field without `group`
  or another control to a field with it.

Change in behaviour: a `Field` given both a `hint` and an `error` now shows
both, the hint first, and the control is described by both. The error used to
replace the hint.

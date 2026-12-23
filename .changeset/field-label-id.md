---
'@ship-it-ui/ui': patch
---

New `useFieldLabelId()` hook. It returns the id of the label of the `Field` around the caller, or
`undefined` when there is no field or the field has no label. A part of a composite control that is
named after the field without being its control, such as a tab list beside an editor, can now point
its `aria-labelledby` at the field's label, with the id of its own words after it. The hook
registers nothing with the field, so the field does not warn that two controls claim it, as it
would if the part called `useFieldControl`; the control itself still binds with `useFieldControl`.

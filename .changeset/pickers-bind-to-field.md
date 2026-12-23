---
'@ship-it-ui/ui': patch
---

`DatePicker`, `DateRangePicker` and `PhoneInput` can now be plain children of
`Field`, as well as a render prop. Each picks up the field's id, its hint and
error as its description, and its invalid state; a date picker takes no
`aria-required`, which a button does not allow. `PhoneInput` binds its
national-number input; the country select is left as it was.

`DatePicker` and `DateRangePicker` take `aria-describedby` and `aria-invalid`.

Changes in behaviour:

- Inside a `Field` with a `label`, each is named by the label where it used its
  built-in name (the placeholder for the date pickers, "Phone number" for
  `PhoneInput`). A date picker is announced as the label and then the date,
  range or placeholder it shows. Outside a `Field`, in a `Field` without a
  label, or given an `aria-label` of its own, the name is as before.
- Each shows the error colour when it is `aria-invalid`, whether from a
  field's error or its own prop: the date pickers on the trigger's border and
  focus ring, `PhoneInput` on the border around the country select and the
  input.
- The calendar popover of a date picker, which is a dialog, is now named: by
  the field's label, or else by the trigger's own name.

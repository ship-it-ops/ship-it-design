---
'@ship-it-ui/ui': patch
---

New field bundles, each a `Field` around one control written as one element:
`TextField` (`Input`), `PasswordField` (`PasswordInput`), `TextareaField`
(`Textarea`), `NumberField` (`NumberInput`), `SelectField` (`Select`),
`ComboboxField` (`Combobox`) and `DateField` (`DatePicker`).
`<TextField label="Email" hint="Work address" error={message} required type="email" />`
renders the same as
`<Field label="Email" hint="Work address" error={message} required><Input type="email" /></Field>`.

Each takes the field's `label`, `hint`, `error` (the message, which marks the
control invalid), `required` and `className` (for the field's wrapper), and
every other prop of its control, which it passes to the control. An `id` goes
to the control and to the field as its `controlId`, so the control keeps it
and stays bound to the field. `required` marks the label with an asterisk and
announces the control as required, except `DateField`'s button, which cannot
carry that attribute; it never sets the control's own `required`, so the
browser's own validation does not block the form. Each bundle forwards its ref
to its control's element (the input, the textarea, or the date picker's
button), except `SelectField`: `Select` takes no ref.

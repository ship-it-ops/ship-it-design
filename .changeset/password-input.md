---
'@ship-it-ui/ui': patch
---

New `PasswordInput`: an `Input` for passwords with a button at its end that
shows and hides the value. The value starts hidden. The button is a toggle
named by `toggleLabel` (default `'Show password'`), a name that does not
change; its `aria-pressed` says whether the value is shown. Showing or hiding
keeps the value, and a pointer press on the button leaves focus in the input.
The button does not submit a form around it, and `disabled` disables it with
the input. It takes every prop `Input` takes except `type` and `trailing`,
forwards its ref to the `<input>`, and binds to a `Field` as a plain child:
`<Field label="Password" error="Too short"><PasswordInput /></Field>`.

---
'@ship-it-ui/ui': patch
---

`Select` accepts an option whose value is the empty string, such as an "All"
choice that clears a filter. It used to throw. The option is a normal choice:
its label shows in the trigger when `value` or `defaultValue` is `''`,
`onValueChange` receives `''` when it is chosen, and a form submits `''` under
the Select's `name` (and nothing while the Select is `disabled`). A named
Select with such an option submits through a hidden input beside it instead of
Radix's native select, and `required` does not block the form for it. A Select
without an empty-valued option is driven exactly as before. The low-level
`SelectItem` still throws on `value=""`.

`Select` also takes `id`, `aria-describedby` and `aria-invalid` and puts them
on its trigger, so it works inside `Field`: the label names it and the hint or
error describes it.

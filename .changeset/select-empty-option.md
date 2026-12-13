---
'@ship-it-ui/ui': patch
---

`Select` accepts an option whose value is the empty string, such as an "All"
choice that clears a filter. It used to throw. The option is a normal choice:
its label shows in the trigger when `value` or `defaultValue` is `''`,
`onValueChange` receives `''` when it is chosen, and a form submits `''` under
the Select's `name` (and nothing while the Select is `disabled`). A named
Select with such an option submits through a hidden input beside it instead of
Radix's native select. `required` blocks the form until something is chosen,
and choosing the empty-valued option counts, with one exception: after a form
reset, such a Select that mounted with nothing chosen shows its empty-valued
option, and that counts as a choice, so the form passes. A Select without an
empty-valued option is driven exactly as before. A low-level `SelectItem` with
`value=""` shows the placeholder when chosen, because an empty value at the
Radix root means nothing is chosen: use `Select` for such an option.

`Select` also takes `id`, `aria-describedby` and `aria-invalid` and puts them
on its trigger, so it works inside `Field`: the label names it and the hint or
error describes it.

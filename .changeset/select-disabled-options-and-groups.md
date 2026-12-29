---
'@ship-it-ui/ui': patch
---

An option in a `Select`'s `options` can be `disabled`, which shows it dimmed and stops it being chosen, and `options` takes `{ label, options }` groups, each shown under its heading. The group type is exported as `SelectOptionGroup`. `SelectSeparator`, a line between items in a composed list, is now exported.

Behaviour change: an entry of the `SelectProps['options']` type can now be a group, which has no `value`. TypeScript code that reads `.value` from each entry of that type must first check that the entry is not a group, for example with `'options' in entry`.

Behaviour change: `SelectLabel` now has default text and padding classes, where it had none. A `className` you pass is merged over them.

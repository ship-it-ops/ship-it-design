---
'@ship-it-ui/ui': patch
---

An option in a `Select`'s `options` can be `disabled`, which shows it dimmed and stops it being chosen, and `options` takes `{ label, options }` groups, each shown under its heading. The group type is exported as `SelectOptionGroup`. `SelectSeparator`, a line between items in a composed list, is now exported.

Behaviour change: `SelectLabel` now has default text and padding classes, where it had none. A `className` you pass is merged over them.

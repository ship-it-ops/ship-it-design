---
'@ship-it-ui/ui': patch
---

Behaviour change: `DatePicker` and `DateField` with `name` now submit the chosen day, such as `2026-04-15`, not a UTC time such as `2026-04-14T20:00:00.000Z`, which could be the day before. The value is still empty when no date is chosen, and `onValueChange` still gives a `Date`. If you read the submitted value, read its three parts: `new Date('2026-04-15')` is midnight UTC, which is the day before in the Americas.

Behaviour change: a disabled `DatePicker` or `DateField` no longer submits its value.

---
'@ship-it-ui/ui': patch
'@ship-it-ui/graph-editor': patch
---

Text-entry controls (Input, SearchInput, Textarea, OTP, NumberInput,
InlineEdit, Select, PhoneInput, DatePicker, DateRangePicker and Combobox) now
show focus with the `focus-ring` border colour instead of the accent, so a
brand that overrides `focusRing` reaches their focus border. `focusRing`
aliases the accent by default, so nothing changes unless you override it.

GraphEditor's default "Add node" button now shows a visible `focus-ring` ring on
keyboard focus; before, its only focus indicator was the faint accent halo.

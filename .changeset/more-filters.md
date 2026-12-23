---
'@ship-it-ui/ui': patch
---

Adds `MoreFilters`, for the filters a page uses less often, behind one button in
a `FilterBar`. The button shows `label` (default `'More filters'`) and, when
`count` is above zero, the number in a badge that a screen reader skips; the
button's name ends with the count in words instead, "More filters, 2 active",
and `countLabel` changes those words. The button opens a popover, a dialog named
by `label`, that fits the space on screen and scrolls inside itself. `open`,
`defaultOpen` and `onOpenChange` control it, and `align` lines it up with the
button.

The popover's content is removed while it is closed, so keep the value of each
filter inside it in the page. Put a `Combobox` in the bar itself, since its list
would be cut off inside the popover; a `Select` or a `DatePicker` works there.

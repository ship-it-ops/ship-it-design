---
'@ship-it-ui/ui': patch
---

The `icon` of a `SegmentedControl` option and the `leadingIcon` of an `AccordionTrigger` also take an element, for an icon that `@ship-it-ui/icons` has no name for. The element is hidden from screen readers, so it adds nothing to the name of the control, and it keeps its own size: 12px matches the named icons in a `sm` segmented control, 14px in a `md` one, and 16px in an accordion. A string is still looked up as an icon name.

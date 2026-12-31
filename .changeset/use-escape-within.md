---
'@ship-it-ui/ui': patch
---

`useEscapeWithin(ref, handler, enabled)` is exported. It calls `handler` on an Escape pressed inside the element `ref` points to. Use it instead of `useEscape` inside a dialog, a drawer or a popover, for something that should close before the overlay does, such as a list or an inline editor: the first Escape closes that and the overlay stays open, and the next one closes the overlay. When such things lie inside each other, each Escape closes the innermost one. An Escape that only cancels text being composed with an input method is left alone.

Pass as `enabled` whether the thing Escape closes is shown. The element is looked up when `enabled` turns true.

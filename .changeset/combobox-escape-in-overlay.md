---
'@ship-it-ui/ui': patch
---

Escape in an open `Combobox` list inside a Radix layer that closes on Escape
(a `Dialog`, a `Drawer`, a `FormDrawer` or a `Popover`) now closes the list
and leaves the layer open; a second Escape closes the layer. Before, the first
Escape closed the whole overlay and the form in it. An Escape typed while an
input method is composing text leaves the list open. Escape with the list
closed behaves as before. Outside an overlay, Escape still closes an open
list, with one difference: that Escape is now default-prevented, so a handler
further out that skips handled keys (`event.defaultPrevented`) ignores it.

---
'@ship-it-ui/ui': patch
---

Escape while editing an `InlineEdit` inside a Radix layer that closes on Escape
(a `Dialog`, a `Drawer`, a `FormDrawer` or a `Popover`) now cancels the edit
and leaves the layer open; a second Escape closes the layer. Before, the first
Escape closed the whole overlay. The same holds for a `FileChip` whose name is
being edited (`onRename`). An Escape typed while an input method is composing
text no longer cancels the edit. Outside an overlay, Escape still cancels the
edit and is default-prevented, with one difference: the key is now marked
handled in the capture phase on `window`, so a capture-phase `keydown` handler
on `document` or on an element around the editor, which used to see that
Escape before it was handled, now sees it default-prevented.

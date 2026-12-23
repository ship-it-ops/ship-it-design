---
'@ship-it-ui/ui': patch
---

In forced-colours mode, such as a high-contrast theme, menus and lists show which item is current.
They used to mark it with a background colour only, which that mode removes, so the current item
looked like every other. The highlighted item in `ContextMenu`, `Menubar` and `Select`, and the
active option in `Combobox` and `CommandPalette`, now draw an outline just inside their edge there.
The selected `Tree` item underlines its label there, so it looks unlike a focus outline. Nothing
changes outside forced colours.

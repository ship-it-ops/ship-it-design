---
'@ship-it-ui/ui': patch
---

Behaviour change: on a right-to-left page, `Select`, `DropdownMenu`, `ContextMenu` and `Menubar` follow the page's direction. They take it from the `DirectionProvider` around them, else from `dir` on `<html>`; a `dir` prop still wins. On such a page the trigger and the list of a `Select`, and the open menu of the other three, are now written right-to-left, where they used to be left-to-right whatever the page said, and in a `Menubar` the left arrow now moves to the next menu and the right arrow to the previous one. The tick of a `MenuCheckboxItem` is on the start side of the item, as the tick of a `MenuRadioItem` already was.

`SelectRoot`, `DropdownMenu`, `DropdownMenuRoot`, `ContextMenu` and `ContextMenuRoot` are now components around the Radix root, with the same props. They used to be the Radix root itself.

Behaviour change: Radix's own `DirectionProvider` no longer reaches `Select`, `DropdownMenu`, `ContextMenu` and `Menubar`. Use the `DirectionProvider` of this package instead, or set `dir` on `<html>`.

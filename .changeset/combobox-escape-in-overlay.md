---
'@ship-it-ui/ui': patch
---

Escape in an open `Combobox` list inside a `Dialog` or `Drawer` (a
`FormDrawer` too) now closes the list and leaves the overlay open; a second
Escape closes the overlay. Before, the first Escape closed the whole overlay
and the form in it. Escape with the list closed, and Escape outside an
overlay, behave as before.

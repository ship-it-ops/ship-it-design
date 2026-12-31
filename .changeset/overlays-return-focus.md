---
'@ship-it-ui/ui': patch
---

`Dialog` and `AlertDialog` take `onCloseAutoFocus`, as `Drawer` and `FormDrawer` do, to send focus somewhere of your choice when they close.

Behaviour change: `Dialog`, `AlertDialog`, `Drawer`, `FormDrawer`, `Sheet`, `WizardDialog`, `CommandPalette`, `Lightbox` and `ListingDetail` opened through `open` now return focus, when they close, to the element that had focus when they opened (for a menu item, the menu's button), where focus used to fall to the page. The drawers of `NavBar` do too. A tooltip on that element shows when focus returns. An `onCloseAutoFocus` that prevents the default still decides where focus goes, and focus is left alone when something else already has it. A `Dialog` or `Drawer` with `modal={false}` that is closed by a press outside it also leaves focus alone, so the page does not scroll back.

When a button in a dialog or drawer closes it and opens another one, focus returns in the end to what opened the first.

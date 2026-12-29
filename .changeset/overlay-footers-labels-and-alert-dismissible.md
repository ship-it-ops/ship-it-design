---
'@ship-it-ui/ui': patch
---

`AlertDialog` takes `dismissible`: when it is `false`, Escape does not close the dialog. `Dialog`, `DialogContent`, `Drawer` and `FormDrawer` take `closeLabel`, the accessible name of their close button, which stays "Close" by default.

Behaviour change: the footers of `Dialog`, `AlertDialog`, `Drawer` and `WizardDialog` wrap onto a second line when their buttons do not fit, where they used to overflow.

---
'@ship-it-ui/ui': patch
---

Behaviour change: at touch density, a tap up to 22px from the middle of a small button now reaches it, although the button is drawn at the same size as before. This covers the Close button of `Dialog`, `Drawer` and `ListingDetail`, the dismiss button of `Alert`, `Banner` and toasts, the button of `PasswordInput` that shows the value, the remove button of `FileChip`, the menu and collapse buttons of `AppShell`, and the phone menu button of `NavBar`. At comfortable density their size and look do not change. At every density, the buttons of `Alert`, `Banner`, `FileChip` and `PasswordInput` are positioned now: give your own sticky header a `z-index`, so that they scroll under it.

At touch density, the area around one of these buttons can reach past the component it is in. If you put a `FileChip` or an `Alert` at the very edge of a box that scrolls, give the box some padding so that the area does not make it scroll; 16px is enough.

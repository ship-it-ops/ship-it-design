---
'@ship-it-ui/ui': patch
---

`Dialog`, `AlertDialog`, `Drawer` and `FormDrawer` take `onOpenAutoFocus`, to choose which element has focus when they open: call `event.preventDefault()` in it and focus the element.

Behaviour change: a `FormDrawer` opens with focus in the first field of its body, where it used to open on the Close button. When that field is a group of radios, focus is on the checked one, or on the first when none is checked. On a phone this opens the keyboard.

Behaviour change: an `AlertDialog` that holds no `AlertDialogCancel` opens with focus on its panel, where focus used to stay on the page behind it.

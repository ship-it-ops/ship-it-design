---
'@ship-it-ui/ui': patch
---

Behaviour change: while a dialog, an alert dialog or a drawer is open, F8 now moves focus out of it to the toasts, so their buttons can be used from the keyboard. The dialog used to pull focus back at once.

Behaviour change: Escape pressed in the toasts then moves focus back into the dialog and leaves it open, where it would otherwise close it.

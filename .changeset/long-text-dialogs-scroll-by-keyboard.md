---
'@ship-it-ui/ui': patch
---

Behaviour change: in `Dialog`, `AlertDialog`, `WizardDialog`, `Drawer` and `FormDrawer`, Tab now stops on the scrolling part while it overflows and holds nothing else that takes focus, so that text longer than the window can be scrolled by keyboard. It is then a `group` named by the overlay's title, or "Content" in a `Dialog` without a title, and shows a focus ring. When the content fits, or holds a control that takes focus, nothing is added.

Behaviour change: an overlay with such text opens with focus on the text when the text comes before its first button: a `Dialog` or a `WizardDialog`, and a `Drawer` or `FormDrawer` with no button in its header (`side="bottom"`, no title, or `dismissible={false}` without `actions`). It used to open on the first button. An `AlertDialog` still opens on its `AlertDialogCancel`, and a `Drawer` with a close button in its header still opens on that. `onOpenAutoFocus`, where the overlay has it, still chooses another element.

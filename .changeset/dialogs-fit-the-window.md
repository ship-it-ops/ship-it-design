---
'@ship-it-ui/ui': patch
---

Behaviour change: a `Dialog`, `AlertDialog` or `WizardDialog` taller than the window is now capped at the window's height less 40px and scrolls its description and content, with the title and footer in view. In a `WizardDialog` the step's content scrolls, and the description stays in view with the title.

The content of `Dialog` and `AlertDialog` is now inside a scrolling element: something positioned to overhang the panel is clipped by it, and the outer margins of the first and last child no longer collapse with the title's and the footer's. A child that renders nothing (a component that returns `null`) still counts as content, and then adds the space a body would have. Otherwise a dialog that fits looks as before.

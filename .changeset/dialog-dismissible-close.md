---
'@ship-it-ui/ui': patch
---

`Dialog` and `DialogContent` take two new props:

- `closeButton` shows a close button, named "Close", in the top right corner
  of the dialog. In `Dialog`, a title gets room on its right so long text
  does not run under it. Defaults to `false`.
- `dismissible={false}` stops Escape and a click or focus outside from
  closing the dialog, and hides the close button. Close it through `open` and
  `onOpenChange`, usually from a button in the footer. Defaults to `true`.

An `onEscapeKeyDown`, `onPointerDownOutside` or `onInteractOutside` passed to
`DialogContent` is still called, whether or not the dialog is dismissible.
Existing dialogs behave as before.

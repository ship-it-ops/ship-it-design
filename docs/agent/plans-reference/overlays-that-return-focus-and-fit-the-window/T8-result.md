# T8 result: the toast list can be reached by keyboard while a modal is open

Result: A

## What was tried

`useFocusScopeBranch` from `@radix-ui/react-focus-scope` (1.3.4, the only copy installed, already a
dependency of `packages/ui`). `ToastFocusBranch`, rendered inside the content of `DialogContent`,
`AlertDialog` and `Drawer`, registers the toast viewport as a branch of that overlay's focus scope.
No second `FocusScope` is rendered. While a branch is mounted, `useEscapeWithin` catches Escape in
the viewport and focus goes back to where it came from.

## What was seen

- Before the change, F8 left focus in the modal: the five new tests that press it with a modal open
  failed. With the change all of them pass, for a dialog, an alert dialog and a drawer. The two that
  cover no provider and no open modal passed before and after.
- In Chrome, on the built Toast page with the dialog open: F8 focused the list, Tab reached the
  toast, "Undo" and "Dismiss", Enter pressed "Undo", Escape put focus back on the dialog's "Done"
  button with the dialog and the toast still there, and a second Escape closed the dialog. This was
  a one-off probe; `overlay-check.mjs` has no check for it.

## What a later change should know

- Only the list is a branch, not the region around it. The region also holds two hidden elements
  that Radix uses to catch Tab at the ends of the list. The trap pulls focus back from them, so Tab
  stops at the last button and Escape is the way back. Focus coming from one of them is not taken as
  the place to return to.
- When the control focus came from has been removed or disabled, as a submit button is while its
  request runs, Escape focuses the open overlay's own panel.
- `Sheet` renders its own Radix content and was not part of this task: F8 does not reach the toasts
  from it.
- In a test, press F8 with `userEvent.keyboard('[F8]')`. `'{F8}'` sends a key with no `code`, which
  Radix does not recognise.

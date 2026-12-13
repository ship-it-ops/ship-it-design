---
type: scar
status: active
created: 2026-12-12
updated: 2026-12-12
summary: 'A control that closes its own popup on Escape in a React onKeyDown also closes the Dialog or Drawer around it: Radix listens on document in the capture phase. Prevent the default from a window capture listener while the…'
paths: [packages/ui/src/patterns/Combobox/Combobox.tsx]
---

# A Radix dialog takes Escape before a control inside it can handle the key

## What Happened

On 2026-12-12 a reviewer of the plan [[field-binding-and-form-drawer]] put a
`Combobox` in an open `FormDrawer`, opened its list and pressed Escape. The
whole drawer closed. The Combobox draws its list in an element of its own, not
in a Radix popover, and closed it from the input's React `onKeyDown`.

Radix's dismissable layer listens for `keydown` on `document` in the capture
phase (`node_modules/@radix-ui/react-dismissable-layer/dist/index.mjs`), which
runs before any handler on the input, so nothing done in `onKeyDown` can come
first. It does skip its dismissal when the event is already default-prevented,
and it ignores a key typed during text composition.

Fixed in `3ed515c` and refined in the commit that follows the review of fixes:
while its list is open, `Combobox` listens on its own window in the capture
phase, and on Escape whose `composedPath()` includes its wrapper it calls
`preventDefault()` and closes the list. It does not stop propagation.

## Tripwire

Writing `if (event.key === 'Escape') close()` in a React key handler of a
control that can sit inside a `Dialog`, `Drawer`, `Popover` or menu.

## Why It Hurt

The user dismisses a suggestion list and loses the form they were filling in.
jsdom reproduces it, so it is testable: render the control inside
`<Drawer open onOpenChange={spy}>`, press Escape with the popup open, and
assert the spy was not called; a second Escape must call it, or the first
assertion cannot fail.

## What To Do Instead

Prefer a Radix primitive for the popup (`Popover`, `Select`): its layer becomes
the top one and takes Escape first, which is why `DatePicker` was never
affected. Where the popup is the control's own element, copy the Combobox's
listener, including the composition check.

Not checked: the other controls here that act on Escape in a React handler
(search `packages/ui/src` for `'Escape'`), such as `InlineEdit`. Each may close
an overlay around it in the same way.

## Related

- [[field-binding-and-form-drawer]]: the plan and its review
- [[two-copies-of-radix-focus-internals-loop-forever]]: the other overlay-inside-overlay failure

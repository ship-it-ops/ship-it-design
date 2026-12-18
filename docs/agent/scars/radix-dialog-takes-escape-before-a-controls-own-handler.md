---
type: scar
status: active
created: 2026-12-12
updated: 2026-12-17
summary: 'A control that closes its own popup on Escape in a React onKeyDown also closes the Dialog or Drawer around it: Radix listens on document in the capture phase. Prevent the default from a window capture listener while the…'
paths:
  [
    packages/ui/src/patterns/Combobox/Combobox.tsx,
    packages/ui/src/components/InlineEdit/InlineEdit.tsx,
    packages/ui/src/hooks/useEscapeWithin.ts,
  ]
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

On 2026-12-17 a review of the branch found the same defect in `InlineEdit`,
and so in a `FileChip` being renamed: Escape cancelled the edit from the
input's React `onKeyDown`, after the `Dialog` around it had closed. The
Combobox's listener became the hook `useEscapeWithin`
(`packages/ui/src/hooks/useEscapeWithin.ts`), and `InlineEdit` uses it while
it is editing. Its input's `onKeyDown` no longer handles Escape at all: under
`act` in a test, a handler kept there ran after the listener and reported the
end of the edit (`onEditingChange`) a second time.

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
affected. Where the popup or the editor is the control's own element, call
`useEscapeWithin(ref, handler, enabled)` with the element the key is typed in
or around, and leave Escape out of the React key handler. The hook holds the
composition check and the `composedPath()` test.

Controls that handle it, as of 2026-12-17: `Combobox` (while its list is open)
and `InlineEdit` (while it is editing), which covers `FileChip`. A search of
`packages/ui/src` for `'Escape'` finds no other control that acts on the key in
a React handler. It does find the public hook `useEscape`, which nothing in
this repository calls: it listens on `document` in the bubble phase and does
not mark the key handled, so a popup closed through it inside a `Dialog` closes
the dialog too. Not changed.

## Related

- [[field-binding-and-form-drawer]]: the plan and its review
- [[two-copies-of-radix-focus-internals-loop-forever]]: the other overlay-inside-overlay failure

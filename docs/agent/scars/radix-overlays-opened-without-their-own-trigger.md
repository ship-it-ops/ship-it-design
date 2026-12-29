---
type: scar
status: active
created: 2026-12-14
updated: 2026-12-14
summary: 'A Radix Dialog opened through `open` has no trigger to return focus to: pass onCloseAutoFocus. A controlled Tooltip kept at open={false} still runs its open path on hover: prevent the trigger handlers.'
paths:
  [
    packages/ui/src/components/Dialog/Drawer.tsx,
    packages/ui/src/patterns/AppShell/*,
    packages/ui/src/patterns/Sidebar/*,
  ]
---

# Radix overlays opened without their own trigger: focus on close, and tooltips that are kept shut

## What happened

Two Radix behaviours surprised the application-shell work (2026-12-13 and 14). Both come from using a Radix overlay in a controlled way, without the trigger part Radix expects.

**A dialog with no trigger loses focus when it closes.** When a Radix dialog closes, it returns focus to its own `Dialog.Trigger`. `Drawer` renders no trigger: the caller opens it through `open`. So after Escape, focus fell to the page body. A reviewer of the plan found it; the plan's own test ("Escape returns focus to the menu button") could not have passed.

**A tooltip that is kept shut still tells the provider it opened.** `NavItem` keeps a `Tooltip` mounted around itself whether or not the rail is collapsed, so toggling the rail does not remount the link, and passes `open={false}` while expanded. Radix's trigger still ran its open path on hover and focus. That path:

- sets the provider to "open the next tooltip instantly";
- dispatches a `tooltip.open` event on `document`, which closes any other open tooltip.

Because `open` stayed false, Radix never ran the matching close, so the instant mode stuck until another tooltip closed. A reviewer of the finished code measured it.

## What to do

- **Dialogs and drawers:** when the opener is a button of your own, pass `onCloseAutoFocus` to the content, call `event.preventDefault()` in it and focus the opener. `Drawer` takes the prop for this, and `AppShell` uses it. Do not focus the opener inside `onOpenChange`: the focus trap is still active then and pulls focus back. Since late December 2026 `Dialog`, `AlertDialog`, `Drawer` and `FormDrawer` return focus to the opener themselves, through `useOpenerFocus` (`packages/ui/src/components/Dialog/useOpenerFocus.tsx`), so this advice applies to an overlay built from Radix's parts.
- **Tooltips kept shut:** pass the trigger an `onPointerMove` and an `onFocus` that call `event.preventDefault()` while the tooltip must stay shut. Radix composes its own handlers after the caller's and skips them when the default was prevented (`composeEventHandlers` in `@radix-ui/primitive`). `NavItem` does this while the rail is expanded.
- **Test it** with a `document` listener for `tooltip.open`: it must not fire for an item whose tooltip is meant to stay shut.
- **Keep a controlled tooltip controlled.** Switching between `open={undefined}` and `open={false}` makes Radix warn on every switch. Radix also does not report a close for a tooltip whose `open` prop is already false, so a state that mirrors it needs its own reset (see the comment in `NavItem`).
- **Scope a `TooltipProvider` to what it owns.** `AppShell`'s provider wraps the bar, the rail and the drawer, not `<main>`: around the page it replaced the application's own tooltip delay.

---
'@ship-it-ui/ui': patch
---

`Banner` and `Alert` take `onDismiss`. When it is set, a dismiss button with
the close icon is rendered after `action` and calls it; `dismissLabel` names the
button (default `'Dismiss'`). The component does not hide itself: remove it from
the tree in `onDismiss`. To offer two actions, pass both to `action` together,
in a fragment or a wrapping element.

Change in behaviour: `live="off"` on an `Alert` now sets `aria-live="off"` and
silences it, as it already did on a `Banner`. It used to leave `aria-live`
unset, so the polite announcements of `role="status"` stayed on.

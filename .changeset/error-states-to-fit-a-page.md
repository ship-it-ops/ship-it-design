---
'@ship-it-ui/ui': patch
---

`ErrorState` and `EmptyState` can stand for a whole page. `titleRef` gives you the heading, so that you can move focus to it when the state appears; pass `live="off"` when you do, or the title is read twice. `plain` leaves out the border, the background, the radius and the padding.

The retry button of `ErrorState` takes its look from `retryVariant` and its size from `retrySize`. Without them it stays small and secondary.

`DataState` takes `errorTitle`, `errorDescription`, `errorReference` and `errorTitleAs` for its default error state, so changing its words no longer needs a custom `errorState`. A custom `errorState` ignores them.

Behaviour change: `EmptyState` and `ErrorState` draw no heading when `title` is `null`. They used to draw an empty one, which a screen reader announced and which took up a gap above the description.

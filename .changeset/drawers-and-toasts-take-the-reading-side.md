---
'@ship-it-ui/ui': patch
---

`Drawer` and `FormDrawer` take `side="start"` and `side="end"`, which follow the reading direction, and their default is now `end` where it was `right`. On a left-to-right page the end side is the right, so a drawer with no `side` opens where it did. `side="left"` and `side="right"` always mean that side, in either direction. The stylesheet has two keyframes for the new sides, `ship-slide-in-start` and `ship-slide-in-end`.

Behaviour change: on a right-to-left page, a drawer with no `side` opens on the left, and the actions in its header stay beside the close button. On such a page toasts sit in the bottom-left corner, slide in from the left and are swiped away to the left, with their coloured edge on the right. The swipe follows the `DirectionProvider` around the `ToastProvider`, else `dir` on `<html>`. On such a page the bar of an indeterminate `Progress` moves from right to left.

Behaviour change: the `DrawerSide` type has two more members, `'start'` and `'end'`. An app that builds a `Record<DrawerSide, …>` adds those two keys.

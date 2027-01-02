---
'@ship-it-ui/ui': patch
---

Behaviour change: on a right-to-left page, `NavBar`, `Sidebar`, `NavItem`, `NavSection` and the phone drawer of `AppShell` sit on the side reading begins on. A left-to-right page is unchanged.

The menu of a horizontal `NavBar` follows the page's direction. It takes it from the `DirectionProvider` around it, else from `dir` on `<html>`; a `dir` prop of `ltr` or `rtl` on the `NavBar` still wins. Inside `<html dir="rtl">` the menu used to be written left-to-right, and its arrow keys moved as on a left-to-right page. Now it is written right-to-left: the left arrow moves to the next item and the right arrow to the previous one, and a dropdown opens under the right end of the menu.

The phone drawer of a `NavBar` and of an `AppShell` opens on the right.

A vertical `NavBar` and a `Sidebar` have their border on the left edge, towards the page. The nested list of a `NavBar` group, and the body of a `NavSection` with an `indent`, are indented from the right with their rule on that side. The text of a `NavItem` that is a button, of a `NavBar` group or dropdown item, and of a collapsible `NavSection` heading is aligned to the right.

The marker of a closed `NavBar` group and of a closed `NavSection` points left, and the icon of the collapse button of an `AppShell` is mirrored.

In a collapsed rail the tooltip of a `NavItem` opens on the left of the item, away from the rail's edge. It follows the `DirectionProvider` around the item, else `dir` on `<html>`.

Behaviour change: Radix's own `DirectionProvider` no longer reaches the menu of a `NavBar`. Use the `DirectionProvider` of this package instead, or set `dir` on `<html>`.

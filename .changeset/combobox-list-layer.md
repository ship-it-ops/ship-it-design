---
'@ship-it-ui/ui': patch
---

A Combobox draws its list in a layer above the page, so a scrolling popover, drawer or dialog no longer cuts it off. The list takes the theme, density and direction of the nearest `data-theme`, `data-density` and `dir` around the box.

A Combobox now works inside `MoreFilters`.

Behaviour change: a Combobox's list opens above the box when there is no room below, where it always opened below.

Behaviour change: a Combobox's list is drawn above dialogs and drawers, where it was drawn below them.

Behaviour change: a Combobox's list is no longer a descendant of the Combobox's wrapper. It is drawn at the end of `body`, or of the shadow root the Combobox is in, so styles and queries that reached it through an ancestor no longer do.

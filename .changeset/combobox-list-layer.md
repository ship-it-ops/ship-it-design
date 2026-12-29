---
'@ship-it-ui/ui': patch
---

A Combobox draws its list in a layer above the page, so a scrolling popover, drawer or dialog no longer cuts it off. The list opens above the box when there is no room below, and it shows above a dialog. It takes the theme and density of the nearest `data-theme` and `data-density` around the box.

A Combobox now works inside `MoreFilters`.

Behaviour change: a Combobox's list is no longer a descendant of the Combobox's wrapper. It is drawn at the end of `body`, or of the shadow root the Combobox is in, so styles and queries that reached it through an ancestor no longer do.

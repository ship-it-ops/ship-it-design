---
'@ship-it-ui/ui': patch
---

`VisuallyHidden` (and so `StatusRegion`, `DataState`'s announcements and every hidden label built on
it) is pinned to the top inline-start corner of its containing block. Before, an absolute box with
no offsets was laid out where it would have been: with no positioned ancestor, that was a spot on
the page itself. In a layout that scrolls an inner area, a hidden live region far down that area
made the whole page scrollable, so scrolling past the end of the content, or dragging a card near
the window's edge, slid the page into blank space. It now adds no height or width to anything.

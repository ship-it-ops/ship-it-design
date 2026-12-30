---
'@ship-it-ui/ui': patch
'@ship-it-ui/markdown': patch
'@ship-it-ui/boards': patch
---

Behaviour change: a visually hidden label inside a scroll box no longer makes the page around the box scroll sideways. This covers the thumbnail strip of `Carousel`, the code area of `CodeBlock`, the panel of `MoreFilters`, a table in `Markdown`, and `Board`.

These boxes are now positioned (`relative`). An absolutely positioned element of yours inside one, with no positioned parent of its own, is now placed from the box and scrolls with it.

In a scroll box of your own, make a hidden label a `VisuallyHidden`, and give the box the class `relative`.

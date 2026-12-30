---
'@ship-it-ui/ui': patch
---

`Tabs` takes `overflow="scroll"`: a horizontal list with more tabs than fit scrolls sideways in its own box, and the active tab is brought into view when the list first renders, when another tab is selected, when tabs are added or removed and when the list's width changes. It works with both variants and beside `actions`. Inside a flex or grid parent, let the item that holds the `Tabs` shrink with `min-w-0`. Without the option nothing changes.

Behaviour change: the folded strip of a vertical `Tabs` with `collapseBelow` brings its active tab into view at the same moments, where it used to stay at its start. A row of `SectionNav`, and a column folded to one, now also brings its current link into view when the row's width changes, for example when a phone is rotated.

The folded strip of a vertical `Tabs`, and of a `SectionNav`, keeps its height in a box of limited height, where it could shrink until its tabs were gone.

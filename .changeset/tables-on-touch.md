---
'@ship-it-ui/ui': patch
---

Behaviour change: at touch density, a `DataTable`'s sort buttons and checkboxes take a tap in 44px. The header row is at least 44px high, and so is each row of a `selectable` table, whose checkboxes are drawn at 22px. At the comfortable density they are drawn as before.

Behaviour change: with `overflow="scroll"` and a `stickyHeader`, a focused row link scrolls to 52px below the top of the box, where it was 40px, so that the taller header does not cover it. This is so at both densities.

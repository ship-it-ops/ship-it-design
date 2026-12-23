---
'@ship-it-ui/ui': patch
---

A disabled `NavItem` link stays put whether it is clicked or opened with Enter,
and a focused `NavItem` shows focus in forced-colours mode.

Changes in behaviour:

- A `NavItem` with `href` and `disabled` no longer navigates or calls its
  `onClick`, from a click or from Enter. It keeps its `href` and
  `aria-disabled="true"` and cancels its own click. Before, only the mouse was
  stopped, and Enter followed the link and called `onClick`.
- A focused `NavItem`, including the items of `NavBar`'s vertical rail and
  drawer, shows an outline in forced-colours mode (such as Windows High
  Contrast), drawn inside the item in a system colour. Before, its focus ring
  disappeared there.

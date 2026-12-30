---
'@ship-it-ui/ui': patch
---

Behaviour change: at touch density, these controls are at least 44px high, so a finger reaches them: the tabs of `Tabs`, the links of `SectionNav`, `NavItem`, the toggle of a collapsible `NavSection`, the links, dropdown buttons, dropdown links and groups of `NavBar`, the segments of `SegmentedControl`, the items of `DropdownMenu`, `ContextMenu` and `Menubar`, the triggers of `Menubar`, the options of `Select`, and `BackLink`. Tabs, section links, segments and `BackLink` are at least 44px wide too. At comfortable density their sizes stay as they were.

Behaviour change: at touch density, the box of a `SegmentedControl` and the bar of a `Menubar` grow to hold their taller contents. If you gave a `SegmentedControl` a height for touch density, you can drop it.

Behaviour change: in a horizontal tab or section link wider than its label, for example one with `flex-1`, the label is now in the middle, where it was at the start. Add `justify-start` to keep it at the start.

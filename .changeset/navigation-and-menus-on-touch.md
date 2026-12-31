---
'@ship-it-ui/ui': patch
---

Behaviour change: at touch density, these controls are at least 44px high, so a finger reaches them: the tabs of `Tabs`, the links of `SectionNav`, `NavItem`, the toggle of a collapsible `NavSection`, the links, dropdown buttons, dropdown links and groups of `NavBar`, the segments of `SegmentedControl`, the items of `DropdownMenu`, `ContextMenu` and `Menubar`, the triggers of `Menubar`, the options of `Select`, and `BackLink`. Segments and `BackLink` are at least 44px wide too. A tab or section link narrower than that keeps its width, and a tap just beside it still reaches it. At comfortable density their sizes stay as they were.

Behaviour change: the tabs of `Tabs` and the links of `SectionNav` are positioned now, at every density: give your own sticky header a `z-index`, so that they scroll under it. They also hold one more element, empty and last, for that tap area; a selector such as `[&>*]` or `:last-child` in your own classes finds it. A `Tab` with `asChild` has the height at touch density, but not the tap area beside it.

Behaviour change: at touch density, the box of a `SegmentedControl` and the bar of a `Menubar` grow to hold their taller contents. If you gave a `SegmentedControl` a height for touch density, you can drop it.

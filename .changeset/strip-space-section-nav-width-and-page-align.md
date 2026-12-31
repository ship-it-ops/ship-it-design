---
'@ship-it-ui/ui': patch
---

The CSS variable `--strip-space` sets the space under the list of a horizontal `Tabs` and under a row of `SectionNav`. Set it once on `:root`, or on a wrapper, to space every strip alike. Without it the space is as before: 12px for underline `Tabs`, and none for pill `Tabs` and `SectionNav`. A `gap-*` class on a `Tabs`, or a `pb-*` class on a `SectionNav`, still wins.

`PageContainer` takes `align`. `align="start"` puts a capped page at the start edge, so it lines up with a full-width one. The default, `"center"`, is unchanged.

Behaviour change: a vertical `SectionNav` now fills the width of its parent, with its line at the end of that width, where it used to be as wide as its longest link. Give the parent a width if the line should stay beside the links. As an item of a flex row it stays as wide as its longest link.

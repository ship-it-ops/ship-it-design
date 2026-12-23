---
'@ship-it-ui/ui': patch
---

`Tabs` has a vertical layout: with `orientation="vertical"` the tabs sit in a
column beside the panels, in both the `underline` and `pill` variants, and
ArrowUp and ArrowDown move between them. The new `collapseBelow` prop (`'sm'`,
`'md'` or `'lg'`) folds that column to a horizontal strip below the breakpoint,
which scrolls sideways when the tabs do not fit; ArrowLeft and ArrowRight then
move between them. It watches the window's width, not the container's, and it
is ignored unless the Tabs is vertical. The layout is drawn with CSS, so the
first paint is right; with `collapseBelow`, server-rendered markup announces
the tabs as horizontal until the page runs.

Change in behaviour: a `Tabs` already given `orientation="vertical"` now draws
its tabs in a column beside the panels, where before it kept them in a row
above them. A horizontal `Tabs` renders as it did.

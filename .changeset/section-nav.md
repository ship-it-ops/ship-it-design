---
'@ship-it-ui/ui': patch
---

Adds `SectionNav`, a row or a column of links to the sections of an area such as settings, drawn
exactly like underline `Tabs`. Use it when each section is its own page with its own address; use
`Tabs` when the panels are on the same page. Pass the sections as `items` (`id`, `label`, `href`,
and an optional `badge` or `disabled`), a `label` that names the navigation landmark, and the `id` of
the current section as `value`, which the page decides from its own route. The current link is
marked with `aria-current="page"`, or `aria-current="true"` with `ariaCurrent="true"` for a row whose
links lead to groups of pages. The links render through the app's `LinkProvider`. A `disabled` link
keeps its `href`, is marked `aria-disabled` and cancels its own click, so the app's link component
must not navigate when a click's default is prevented. `orientation="vertical"` draws a column, and
`collapseBelow` folds it to a row below a breakpoint. A row that does not fit scrolls sideways and
brings the current link into view.

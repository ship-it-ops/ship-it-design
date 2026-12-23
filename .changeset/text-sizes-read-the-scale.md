---
'@ship-it-ui/ui': patch
'@ship-it-ui/shipit': patch
'@ship-it-ui/graph-editor': patch
'@ship-it-ui/map': patch
'@ship-it-ui/next': patch
---

Component text sizes now read the type scale (`text-caption`, `text-body-sm`,
`text-body` and the other steps) instead of a pixel size written into the
class, so a `typography.fontSize` override in `ship-it.config.ts` reaches them.
A pixel size is left only on an icon or glyph, or where the scale has no step
of that size.

Rendering is unchanged, except that six small uppercase section labels are now
10px instead of 9px, matching the other labels of that kind: the group label in
`Sidebar`, the group heading in `CommandPalette`, the breakdown caption in
`HealthScore`, the heading in `GraphLegend` and the two section headings in
`GraphInspector`.

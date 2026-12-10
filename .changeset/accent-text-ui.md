---
'@ship-it-ui/ui': patch
---

Accent-coloured text is one step stronger in both themes. Text and glyphs
that were set in the accent colour (the `link` Button, active navigation rows
in Sidebar, NavBar, Tree, Combobox, CommandPalette and Select, the `accent`
Badge, Alert, EmptyState and listing tones, the current Stepper step and
Pagination page, eyebrows, check marks and sort arrows) now use
`text-accent-text`. That moves their contrast from about 6.3:1 to 8.4:1 in
light and from 11.9:1 to 15.2:1 in dark. A brand's accent is often too light
to read as text, and `accent-text` is the token a theme sets for exactly that,
so branded text stays readable. Accent fills, borders, rings and strokes are
unchanged.

---
'@ship-it-ui/tokens': patch
'@ship-it-ui/ui': patch
---

Add role tokens a branded consumer can override without moving the accent.

**New colour roles**, in both themes: `primary` (the fill of filled actions and
of a control's "on" state), `onPrimary` (text on it), and `info` with `infoFg`
and `infoText` (an informational status colour beside `ok`, `warn` and `err`).
They generate `bg-primary`, `text-on-primary`, `border-primary`, `ring-primary`,
`bg-info`, `text-info`, `text-info-fg` and `text-info-text`. By default each
aliases the accent family (`accent`, `onAccent`, `accentText`), so nothing
changes until you override one.

**New font family** `heading` (`--font-family-heading`, `font-heading`) for
titles. It defaults to the sans family.

**Contrast fixes** for three default pairs that missed 4.5:1:

- Dark theme `textDim` is slightly lighter (`#80808a`, was `#7c7c86`): 4.62:1 on
  `panel-2`, up from 4.37:1. Dim text looks a touch brighter.
- Light theme `okFg` is pure black (`#000000`): 4.75:1 on `ok`, up from 4.47:1.
- Light theme `warnFg` is white (`#ffffff`): 4.96:1 on `warn`, up from 3.99:1.
  Text on a solid warning fill in the light theme turns from near-black to white.

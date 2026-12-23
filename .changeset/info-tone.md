---
'@ship-it-ui/ui': patch
---

An `info` tone on Toast, Badge, Banner and Alert, drawn from the `info` colour
roles. By default those roles alias the accent colours, so nothing looks
different until a theme sets them.

- **Toast**: the existing `variant: 'info'` now uses `text-info` for its glyph
  and `border-l-info` for its left rule, instead of the accent colour.
- **Badge**: new `variant="info"`; its label reads `text-info-text` and its dot
  `bg-info`.
- **Banner**: new `tone="info"`, with a tinted `info` background,
  `text-info-text` and an `ℹ` glyph.
- **Alert**: new `tone="info"`, with an `info` left rule and a `text-info` `ℹ`
  glyph.

Default tones are unchanged, and the `accent` tones remain.
In TypeScript, `AlertTone`, `BannerTone` and the Badge `variant` type gain
`'info'`, so a `Record` keyed by one of them needs the new key.

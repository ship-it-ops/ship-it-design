---
'@ship-it-ui/ui': patch
---

The status glyphs in `Toast`, `Alert` and `Banner` are now drawn icons instead
of text characters: `info` for info (and Alert's `accent` tone), a check in a
circle for `ok`, a warning triangle for `warn`, a cross in a circle for `err`,
and a bell for Toast's `default` variant. Each icon takes its tone's colour
from the element around it. Banner's `accent` tone keeps its `✦` brand mark, and
a caller's `icon` still replaces the glyph in Alert and Banner. The close
buttons in `Toast` and `Drawer` now show the close icon instead of `×`; their
accessible names are unchanged. A toast's status glyph is now hidden from
screen readers, so it is no longer read out before the toast's title.

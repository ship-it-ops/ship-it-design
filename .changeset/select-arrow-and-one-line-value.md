---
'@ship-it-ui/ui': patch
---

Behaviour change: a `Select`'s arrow is now an icon from the icon set, larger than the text character it replaces, and `SelectTrigger` draws the same one. A value too long for a `Select` is cut with an ellipsis and no longer wraps onto a second line. A `Select` in a row that cannot wrap can now shrink where it used to overflow the row.

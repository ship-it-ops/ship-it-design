---
'@ship-it-ui/icons': patch
---

`IconGlyph` and `DynamicIconGlyph` no longer set an inline `color`, so a
colour class on the icon itself (`<IconGlyph className="text-rating" />`)
takes effect.

Change in behaviour: an icon given a colour class now shows that colour, where
before it kept the colour of the surrounding text. An icon with no colour class
looks the same, since it still inherits the text colour, and a `style={{ color }}`
passed to the icon still applies.

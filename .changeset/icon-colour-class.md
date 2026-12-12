---
'@ship-it-ui/icons': patch
'@ship-it-ui/ui': patch
'@ship-it-ui/shipit': patch
---

`IconGlyph` and `DynamicIconGlyph` no longer set an inline `color`, so a
colour class on the icon itself (`<IconGlyph className="text-rating" />`)
takes effect.

Change in behaviour: an icon given a colour class now shows that colour, where
before it kept the colour of the surrounding text. An icon with no colour class
looks the same, since it still inherits the text colour, and a `style={{ color }}`
passed to the icon still applies.

These icons now show the colour their class names:

- `@ship-it-ui/ui`
  - The stars of a read-only `Rating`: filled stars are the rating colour and
    empty ones the dim rating colour, where before both were the text colour
    unless a custom `color` was passed.
  - The rating star in `ListingCard` and in `ListingDetail`.
  - The chevron and the leading icon of an `AccordionTrigger`: both dim, and
    they no longer follow the trigger's hover colour.
  - The calendar icon in the `DateRangePicker` trigger: dim with no range
    chosen, accent once one is.
- `@ship-it-ui/shipit`
  - The chevron in `EntityList`.
  - The entity type glyph in the `entityColumn()` column of `EntityTable` and
    in `EntityListRow`, which now shows the entity type's colour.

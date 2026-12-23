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
  - The stars of a read-only `Rating`: empty stars are the dim rating colour,
    where before they were the text colour, with or without a custom `color`.
    Filled stars are the rating colour, where before they were the text
    colour; with a custom `color` they show that colour, as before.
  - The rating star in `ListingCard` and in `ListingDetail`.
  - The chevron and the leading icon of an `AccordionTrigger`: both dim, and
    they no longer follow the trigger's hover colour.
  - The calendar icon in the `DateRangePicker` trigger: dim with no range
    chosen, accent once one is.
- `@ship-it-ui/shipit`
  - The chevron in `EntityList`.
  - The entity type glyph in the `entityColumn()` column of `EntityTable` and
    in `EntityListRow`, which now shows the entity type's colour.

---
'@ship-it-ui/ui': patch
'@ship-it-ui/boards': patch
'@ship-it-ui/markdown': patch
---

The components import the icons they draw one by one, from `@ship-it-ui/icons/glyphs`, where they used to look each one up by name among all the icons. They look the same as before.

`Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail` and `ComparisonTable` can draw an icon that the app names, so they still look that one up, which needs all the icons.

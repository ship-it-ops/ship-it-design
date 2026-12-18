---
'@ship-it-ui/ui': patch
---

Titles now use the heading font. `Heading` (behind `titleAs`), Dialog, AlertDialog, Drawer, Sheet, WizardDialog, ListingDetail and Card titles carry `font-heading`. By default the heading font is the sans family, so a title that was in the sans family looks the same. A title that took another font from the text around it, such as one inside a `font-mono` region or in an app that sets its font in its own CSS, now takes the sans family: set `typography.fontFamily.heading` in the config, or pass a font class to the title. When a brand sets `typography.fontFamily.heading`, these titles follow it.

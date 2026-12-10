---
'@ship-it-ui/ui': patch
---

Titles now use the heading font. `Heading` (behind `titleAs`), Dialog, AlertDialog, Drawer, Sheet, WizardDialog, ListingDetail and Card titles carry `font-heading`. Nothing changes by default, since the heading font falls back to the sans family; when a brand sets `typography.fontFamily.heading` in its config, these titles follow it.

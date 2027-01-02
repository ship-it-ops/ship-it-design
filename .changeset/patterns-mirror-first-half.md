---
'@ship-it-ui/ui': patch
---

Behaviour change: on a right-to-left page, `Alert`, `Banner`, `CommandPalette`, `FilterPanel`, `OnboardingChecklist`, `PriceBreakdown`, `Progress`, `RecordCard`, `RecordRow` and `TabBar` are mirrored. A left-to-right page is unchanged.

In an `Alert`, the coloured rule of the tone is on the right edge, where reading begins, and the gap before the `action` is on its right.

In a `Banner`, the `action` is pushed to the left end of the row.

In a `CommandPalette`, the text of an option is aligned to the right. The panel stays centred.

In a `FilterPanel`, the reset button and the count of each option are at the left end of their rows, a facet heading is aligned to the right, and the marker of a closed facet points left.

In an `OnboardingChecklist`, the progress label is at the left end of the header and the text of an item is aligned to the right.

In a `PriceBreakdown`, the gap beside the `currency` of the total is on its right. That puts it between the total and a currency written in a right-to-left script, which is drawn to the left of the total. A code in Latin letters, such as `USD`, is drawn to the right of a total in digits, and the gap is then on its far side.

In a `Progress`, the percent is at the left end of the label row.

In a `RecordCard` and a `RecordRow`, a title that is a button (`onClick` without `href`) aligns its text to the right.

In a `TabBar`, the `badge` of an item hangs off the top left corner of its icon.

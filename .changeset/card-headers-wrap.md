---
'@ship-it-ui/ui': patch
---

Behaviour change: the header of `Card` wraps. The `actions` drop below the title when they would leave it less than 8rem, or less than half of a narrow card, also when the title is shorter than that. Actions that do not fit on one line wrap onto more, so they stay inside the card.

Behaviour change: in the title of `Card` and `CardLink`, a word too long for the card breaks onto the next line, where it used to run out of the card.

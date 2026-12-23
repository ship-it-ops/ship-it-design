---
'@ship-it-ui/ui': patch
---

`Card` and `CardLink` take `titleAs`, a heading level from `h1` to `h6`. With it, the card's title
renders as that heading, looking the same, so a page built from cards has headings a screen-reader
user can move between; a clickable card's button is still named by the title. Without it the title
stays a plain `div`, as before, so existing pages keep their document outline.

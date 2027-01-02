---
'@ship-it-ui/ui': patch
---

Behaviour change: on a right-to-left page, `Carousel` scrolls to its slides and counts them, and the arrow keys and buttons of `Lightbox` follow the reading direction. A left-to-right page is unchanged.

A `Carousel` used to stay on its first frame, which in a looping one is a copy of the last slide, and to report negative indexes. It now scrolls to the slide it is asked for, and `onIndexChange` gets indexes from 0 to the last slide. Its previous button is at the start side, the right, and its next button at the end side, and their carets are mirrored: the previous one points right and the next one left.

In a `Lightbox`, Left shows the next photo and Right the previous one. Its previous button is at the start side and its next and close buttons at the end side, with the carets mirrored in the same way. A lightbox is drawn in `<body>`, outside whatever opened it, so it follows `dir` on `<html>`, not the direction of the region it was opened from.

`ListingCard` shows its photos in a `Carousel`, and `ListingDetail` in a `Carousel` and a `Lightbox`, so both change with them.

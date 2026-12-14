---
type: scar
status: active
created: 2026-12-14
updated: 2026-12-14
summary: Scrolling a child into view by setting scrollLeft from its offsetLeft? offsetLeft is measured from the nearest positioned ancestor, often body. Make the scroller `relative`, and never use scrollIntoView on a strip.
paths: [packages/ui/src/patterns/SectionNav/*]
---

# offsetLeft is measured from the offsetParent, not from the scroller

## What happened

`SectionNav` scrolls its current link into view when its row overflows. The plan (2026-12-13) told the task to read the link's `offsetLeft` and `offsetWidth` "relative to the scroller" and set the scroller's `scrollLeft`.

`offsetLeft` is measured from the element's `offsetParent`, which is the nearest positioned ancestor. Nothing in `SectionNav` was positioned, so the `offsetParent` was `body`, and the offset included everything to the left of the nav: a sidebar, a page gutter. Four reviewers of the plan caught it. Two showed it in headless Chrome: with a 300px column beside a 200px strip, a link already in view reported an offset of 396, and the maths scrolled it out of sight.

The planned test stubbed `offsetLeft` directly, so it could not have seen the fault.

## What to do

- Give the scrolling element `relative`. It becomes its children's `offsetParent`, and `offsetLeft` is then measured from it and does not change as it scrolls. `SectionNav` adds `relative` to its own scroller and tests for the class.
- Or compute the position from `getBoundingClientRect()` of both elements plus the scroller's `scrollLeft`.
- Do not use `scrollIntoView` for this: it can scroll the window as well ([[scrollintoview-block-nearest-drags-window]]).
- A test that stubs layout numbers proves the arithmetic only. Check the real thing in a browser, on a page where the nav does not start at the page's edge.
- In a right-to-left page `scrollLeft` runs from 0 to negative values. `SectionNav` leaves that case alone and says so.

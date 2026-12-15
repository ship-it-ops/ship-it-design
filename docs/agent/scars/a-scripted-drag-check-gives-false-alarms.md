---
type: scar
status: active
created: 2026-12-15
updated: 2026-12-15
summary: Checking a drag in a real browser? Centre the whole list in the window (not just the handle), wait for scrolling to settle, move the mouse in small timed steps past the 4px start distance, and print data-dragging before…
paths: [packages/boards/src/*]
---

# A scripted drag reports faults that are the script: keep the target in view, wait for scrolling, move in steps

## What happened

Checking `SortableList` and `Board` in Chrome with `playwright-core`, four "failures" in a row were the script's, not the component's:

- `scrollIntoViewIfNeeded()` on the first handle left the rest of the list below the window, so the drop point was outside the window and the drop was (correctly) cancelled.
- The docs page scrolls smoothly, so a rectangle read straight after a scroll was stale.
- A drag from one card to a card at the same height in the next column moved 4px, which is the start distance: no drag began, and Escape then closed the drawer (correctly).
- The Chrome extension's one-call drag sends almost no pointer movement, so dnd-kit had no pointer position at the drop.

## What to do

- Put the whole component in view first: `el.scrollIntoView({ block: 'center', behavior: 'instant' })`, then wait about 500 ms.
- Press, move in 15 to 20 steps of a few pixels with about 16 ms between them, hold about 120 ms, release.
- Before reading a result as a fault, print `document.querySelectorAll('[data-dragging=true]').length` during the drag (0 means no drag began) and whether the drop point is inside the window.
- A cross-column drop lands where the card is shown, and the cards shift as soon as the column is entered: a target rectangle measured before the drag is stale once the card is inside the column.

## Why it matters

jsdom has no layout, so the drag behaviours that broke in review (scrolling during a drag, a board scrolling away) can only be seen in a browser. A script that cries wolf costs the trust those checks need. The working scripts' shape is in this note; they lived in a scratch folder and are not in the repository.

---
type: scar
status: active
created: 2026-12-15
updated: 2026-12-15
summary: Working out where a drag ended from the press point plus dnd-kit's delta? delta includes every scroll since the drag began, so after a scroll the guess is off by that much. Keep the pointerCoordinates the collision dete…
paths: [packages/boards/src/dnd.tsx]
---

# dnd-kit's delta includes scrolling, so it cannot place the pointer

## What happened

`SortableList` and `Board` cancel a drop made outside the component. The first version worked the pointer out as "where it was pressed + `delta`" from dnd-kit's `onDragEnd` event. Three reviewers, in Chrome on the built docs, saw drops inside the list cancelled without a word whenever anything scrolled during the drag: the page auto-scrolling, the board scrolling sideways into its last column.

## Cause

In `@dnd-kit/core` 6.3.1 the `delta` handed to `onDragMove` and `onDragEnd` is the scroll-adjusted translate: pointer movement plus the change in every scrolling ancestor's offset since the drag began. After a scroll of S pixels the guessed pointer is S pixels away from the real one.

## What to do

The collision detection is called with `pointerCoordinates`, which is the press point plus the raw pointer movement, with no scroll in it. `useDropPointer` in `packages/boards/src/dnd.tsx` wraps the collision detection, keeps the last value, and `droppedOutside` reads that (commit `9beb0f3`).

## How it was confirmed

The scroll tests in `SortableList.test.tsx` and `Board.test.tsx` (a real `DndContext`, `scrollTop` changed during the drag) fail when the drop is judged from `delta` again. In Chrome, a drag during which the page scrolled 150px then lands and is announced.

## Tripwire

jsdom has no layout and does not scroll, so a test only sees this if it changes `scrollTop` itself during the drag (`stubScroll` in `packages/boards/src/test/drag.ts`).

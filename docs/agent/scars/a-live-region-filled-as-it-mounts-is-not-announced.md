---
type: scar
status: active
created: 2026-12-12
updated: 2026-12-12
summary: A status region must be in the page, empty, before its text changes; text set in a mount effect lands in the same instant and is likely missed. Leave the region empty for about 100ms after mount, then let it follow the state, as DataState does
paths:
  [
    packages/ui/src/patterns/DataState/*,
    packages/ui/src/patterns/EmptyState/*,
    packages/ui/src/patterns/LoadingState/*,
  ]
---

# A live region that gets its text as it mounts is not announced

## What Happened

Plan [[page-states-links-and-page-header]] built `DataState`, which tells a
screen reader that a region is loading or empty through a visually hidden
`role="status"` element. It took three reviews to get the timing right, each
and a fourth to get the delay right, each catching what the one before had let through (2026-12-12):

1. The first design rendered the element with its text already in it. A region
   that is inserted holding its text is usually not read: screen readers
   announce a change to a region they already know about. Most data regions
   mount while already loading, so the commonest case was silent.
2. The plan was changed to render the element empty and set a `mounted` flag in
   an effect. Kept in `DataState` itself, that flag rendered the component
   twice on every mount and called a function child twice; it moved to a small
   private `StatusRegion` component.
3. After the build, a reviewer timed it in React 19 without `act`: the element
   was inserted empty and filled before the next `setTimeout(0)`. No frame
   falls between the two, so the browser most likely exposes a region that
   already has its text, which is case 1 again.

4. The first fix delayed every change of text by 100ms. The reviewer of that
   fix showed the cost: a state shorter than 100ms was never announced, and a
   label that changed every 50ms announced nothing at all.

The fix that stands: `StatusRegion` holds one flag, false at first, set true by
a 100ms timer started on mount, and renders the message only once the flag is
true (`packages/ui/src/patterns/DataState/DataState.tsx`). So the region mounts
empty, takes its text a tenth of a second later, and after that follows the
state in the same render. React Aria's live announcer does the same: it waits
100ms once, before the first message after its region is inserted. With the
earlier, every-change version, a browser check on the built docs site saw the
region empty for two frames and at 60ms after a switch to loading, and holding
its text by 180ms.

Nobody has heard it. Whether a given screen reader announces it is the
maintainer's check, listed in the plan's Status.

## Tripwire

Writing `role="status"` or `aria-live="polite"` on an element that is rendered
together with its message; or "fixing" that with a mount effect that sets the
text at once.

## Why It Hurt

Every test passed at each stage. jsdom has no screen reader and no frames, and
React Testing Library's `render` flushes effects before the first assertion, so
"empty on the first render" cannot even be seen through it. The checks that can
fail are `renderToString` (the server's markup has an empty region) and fake
timers around the delay.

## What To Do Instead

- Keep one status region mounted for the life of the component and change only
  its text. Hold the first text back for about 100ms after mount; do not delay
  later changes, or short states are never announced.
- `role="alert"` is different: it is announced when it is inserted with its
  text. `ErrorState` relies on that, and `EmptyState`'s `live="assertive"`.
- Keep controls out of a live region: a button whose busy state changes inside
  an alert makes the alert speak again. `ErrorState`'s retry button sits
  outside it.
- A component that shows a visible label and also announces it will be read
  twice by someone reading line by line. `DataState` accepts that; its default
  `LoadingState` is given `announce={false}` so at least only one of the two is
  a live region.

## Related

- [[page-states-links-and-page-header]]: the plan and its three reviews
- [[data-state-focus-and-repeated-announcements]]: what is still open

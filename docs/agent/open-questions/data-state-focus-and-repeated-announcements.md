---
type: open-question
status: active
created: 2026-12-12
updated: 2026-12-12
summary: Open for the maintainer on DataState and ErrorState: focus falls to the page body after a retry succeeds, a second failure is not announced again, and the loading label is met twice when reading line by line
paths: [packages/ui/src/patterns/DataState/*, packages/ui/src/patterns/ErrorState/*]
---

# Where should focus go after a retry succeeds, and should DataState say more?

## Question

Three things about `DataState` and `ErrorState` were left as they are by plan
[[page-states-links-and-page-header]], each found by a reviewer on 2026-12-12
and none tried with a screen reader.

1. **Focus after a successful retry.** While a retry runs, the error state
   stays and its button keeps focus. When the data arrives, the error state is
   replaced by the content, the focused button is gone, and focus is on the
   page body; nothing is announced. Confirmed in a browser on the docs' list
   page. Should `DataState` move focus (to what?), announce "loaded", or leave
   it to the application as it does now?
2. **A retry that fails again.** The alert's text does not change, so nothing
   is announced the second time. A caller can change the `description` or
   remount the state with a `key`.
3. **Read twice.** The hidden status region keeps its text while the state
   shows, so a user reading line by line meets "Reading your world." in the
   region and again as the visible label (or, with a table, in its first
   cell). Nothing is announced twice as a live region.

## What is known

- The docs page and the JSDoc say that focus returns to the page after a
  successful retry, and that an application moves it if it needs to.
- `ErrorState`'s retry button stays focusable while busy (`aria-disabled`, not
  `disabled`) without changing `Button`. The same question for `Button`'s own
  `loading` is in [[form-drawer-says-nothing-while-saving]].
- `DataState` has no prop for the heading level of its default error and empty
  states (both `h3`); a page that needs another level passes its own state.

## Options

For 1: a `ref`-like prop naming what to focus; focus the first focusable thing
in the content; or nothing. For 3: clear the region's text a moment after it is
set, which changes what the tests read.

## Who decides

The maintainer, with the screen-reader checks listed in the plan's Status.

## Related

- [[page-states-links-and-page-header]]
- [[a-live-region-filled-as-it-mounts-is-not-announced]]

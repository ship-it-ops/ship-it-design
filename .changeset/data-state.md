---
'@ship-it-ui/ui': patch
---

Adds `DataState`, which shows a region's error state, loading state, empty state
or content, in that order of precedence, so a page no longer writes that chain of
conditions around every fetch. It takes `error` (any value other than `null`,
`undefined` and `false`), `loading` and `empty`, and shows `ErrorState`,
`LoadingState` (label `loadingLabel`, default `'Reading your world.'`) or
`EmptyState` (title `emptyLabel`, default `'Nothing to show'`) by default;
`errorState`, `loadingState` and `emptyState` replace them, a slot given `null`
shows nothing for that state, and a function `errorState` is called with the
error. `onRetry` and `retrying` reach the default error state's retry button.
Children written as a function are called only when the content shows.

It keeps one visually hidden status region mounted in every state, empty on the
first render, and announces `loadingLabel` while loading and `emptyLabel` while
empty, also when a custom or `null` slot replaces the default; the region takes
its text a tenth of a second after the state changes, so a screen reader reads
it as a change. It renders no element of its own, so it takes no ref and no
`className`.

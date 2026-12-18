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
error. A `null` `loadingState` or `emptyState` is still announced, but a `null`
`errorState` is not, since the default error state is what announces a failure,
so use it only when the failure is reported some other way. `onRetry` and
`retrying` reach the default error state's retry button. Children written as a
function are called only when the content shows.

It keeps one visually hidden status region mounted in every state, and announces
`loadingLabel` while loading and `emptyLabel` while empty, also when a custom or
`null` slot replaces the default. The region is in the page, empty, when the
component mounts, so a screen reader reads its text as a change; it takes its
text a tenth of a second later, and after that follows the state at once. It
renders no element of its own, so it takes no ref and no `className`.
After a retry succeeds from the focused error state, it moves focus into the
content: to the element of the `focusAfterRetry` ref, or else to the content's
first control that takes focus (of a radio group or a set of tabs, the checked
radio or the selected tab). When no control takes focus, it announces
`loadedLabel` (default "Loaded."). A retry that fails again is announced again
when `error` takes a new value, so keep the same `error` value for as long as a
failure stands: a caller that builds a new error object on every render has the
error announced on every render, and a custom `errorState` remounted each time.
The status text clears a moment after it is read.

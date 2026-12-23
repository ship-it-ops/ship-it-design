---
'@ship-it-ui/ui': patch
---

Adds `ErrorState`, what a region shows when its data could not be loaded. It is
built on `EmptyState` in the error tone: a title (default `'We lost the
thread.'`), a `description` in the caller's words, and an optional `reference`,
an error or request id a user can quote to support, shown under the description
with a `referenceLabel` (default `'Reference'`). The title, the description and
the reference are one `role="alert"` region by default, announced as soon as the
state appears without moving focus; `live="polite"` makes it a `role="status"`
and `live="off"` renders no region.

`onRetry` adds a retry button (label `retryLabel`, default `'Retry'`) outside the
region, and `action` one more control after it. While `retrying` the button
shows a spinner and is `aria-disabled` and `aria-busy` rather than natively
disabled, so it keeps the keyboard user's focus and ignores a click. `announceKey` announces the state again when it
takes a new value, without remounting its actions.

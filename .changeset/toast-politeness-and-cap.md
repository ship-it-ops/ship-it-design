---
'@ship-it-ui/ui': patch
---

`ToastProvider` takes `max`, the most toasts shown at once, default 5. A toast
that would pass it first removes the oldest toast that closes on its own, or the
oldest of all when every toast has `duration: 0`; replacing a toast by its `id`
removes none. The new `ToastProviderProps` type describes its props.

Changes in behaviour:

- **Only error toasts interrupt.** An `err` toast is still announced
  assertively; every other variant is now announced politely, so a screen
  reader finishes what it is saying first. Before, every toast was announced
  assertively.
- **The stack has a limit.** At most five toasts show by default, where before
  there was no limit. Pass a larger `max` to keep more.

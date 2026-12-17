---
'@ship-it-ui/ui': patch
---

A `Combobox` with `name` now submits only the chosen option's value under that name, and an empty
string when nothing is chosen. Its typed text is no longer submitted, so a form that read the label
under that name now gets the value.

`FormDrawer` keeps focus on its submit button while `submitting`: the button is busy and
`aria-disabled` rather than natively disabled. A screen reader hears the new `submittingLabel`
(default "Saving your changes.").

`DataState` moves focus into the content after a retry succeeds from the focused error state: to the
element of the new `focusAfterRetry` ref, or else to the content's first control that takes focus
(of a radio group or a set of tabs, the checked radio or the selected tab). When no control takes
focus, it announces the new `loadedLabel` (default "Loaded."). A retry that fails again is
announced again when `error` takes a new value, so keep the same `error` value for as long as a
failure stands: when a caller builds a new error object on every render, the user now hears the
error announced on every render, and a custom `errorState` is remounted each time. `DataState`'s
status text clears a moment after it is read.

`StatusRegion` takes `clearAfter`, in milliseconds, to remove a message that long after it appears.
`ErrorState` and `EmptyState` take `announceKey`: a new value announces the state again without
remounting its actions.

The focused item of `DropdownMenu`, `ContextMenu`, `Menubar`, `Select`, `Combobox` and
`CommandPalette` now shows a ring in the focus-ring colour, besides its background.

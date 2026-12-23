---
'@ship-it-ui/ui': patch
---

A `Combobox` with `name` now submits only the chosen option's value under that name, and an empty
string when nothing is chosen. Its typed text is no longer submitted, so a form that read the label
under that name now gets the value.

`EmptyState` takes `announceKey`: a new value announces the state again without remounting its
actions.

The focused item of `DropdownMenu`, `ContextMenu`, `Menubar`, `Select`, `Combobox` and
`CommandPalette` now shows a ring in the focus-ring colour, besides its background.

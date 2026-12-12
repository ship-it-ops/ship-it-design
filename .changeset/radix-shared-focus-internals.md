---
'@ship-it-ui/ui': patch
---

A `Select` or a `ContextMenu` inside an open `Dialog` or `Drawer` now works.
Before, clicking the `Select`'s trigger or right-clicking the context menu's
target there started an endless loop of focus moves that overflowed the
stack. `Select` and `ContextMenu` now use the Radix release
(`@radix-ui/react-select` and `@radix-ui/react-context-menu` 2.4.4) that
shares its focus and layer handling with `Dialog`, `Drawer` and `Popover`, so
the open list or menu takes focus and Escape first, and a second Escape closes
the overlay.

The ranges of the Radix overlay packages (`react-dialog`,
`react-alert-dialog`, `react-popover`, `react-hover-card`, `react-tooltip`,
`react-toast`, `react-dropdown-menu`, `react-menubar` and
`react-navigation-menu`) now start at the versions this release was tested
with. An application that also installs Radix packages of its own should end
up with a single version of `@radix-ui/react-focus-scope` and of
`@radix-ui/react-dismissable-layer`; `npm ls @radix-ui/react-focus-scope
@radix-ui/react-dismissable-layer` shows them. If it has more than one, a
`Select` inside a `Dialog` can loop again; the package manager's `overrides`
for those two packages fixes it.

Changes in behaviour:

- A form reset now puts a `Select` back to the value it mounted with, and
  calls `onValueChange` with that value (`''` when nothing was chosen; a
  `Select` with an option whose value is `''` then shows that option).
- A `required` `Select` that has an option whose value is `''` now blocks its
  form until something is chosen, that option included.
- Radix's hidden native select no longer fires a bubbling `change` event when
  the caller changes the value, only when the user chooses.

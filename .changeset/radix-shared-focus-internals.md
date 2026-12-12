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
with, so an application that installs `@ship-it-ui/ui` resolves one matching
set.

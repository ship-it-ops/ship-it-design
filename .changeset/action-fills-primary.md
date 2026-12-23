---
'@ship-it-ui/ui': patch
---

Filled actions and the "on" state of controls now read the `primary` and
`on-primary` colour roles instead of the accent, so a brand can set its action
colour apart from its accent. By default `primary` aliases the accent, so most
surfaces look the same. Primary, destructive and success `Button`s and
`IconButton`s, `SplitButton`, `FAB`, the checked `Checkbox`, `Switch` and
`Radio`, the `Slider` range and thumb, the selected `SwatchGroup` swatch and
`Carousel` thumbnail, the `TabBar` centre action, the selected `Calendar` day
and the `DataTable` row checkboxes all move. Dots, underlines, progress bars
and carets stay on the accent.

Two changes you will see:

- **Primary hover**: a primary `Button` or `IconButton` and the `TabBar` centre
  action now shift 10% toward their text colour on hover instead of
  brightening, so the hover stays visible on a near-black fill.
- **Success button, light theme**: its text is black instead of white;
  destructive and success fills now use their own `err-fg` and `ok-fg` text
  colours.

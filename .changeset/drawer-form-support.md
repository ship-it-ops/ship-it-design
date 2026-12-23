---
'@ship-it-ui/ui': patch
---

`Drawer` can now hold a form in a side panel. Five new props:

- `description` is shown under the title and becomes the drawer's
  accessible description.
- `footer` is a row pinned below the scrolling body, so its buttons stay in
  view while the body scrolls.
- `actions` puts controls in the header, between the title and the close
  button (left and right drawers with a `title`).
- `size` (`sm` 320px, `md` 420px, `lg` 560px, `xl` 720px; default `md`) sets
  the width of a left or right drawer. `width` still wins when given, and a
  drawer with neither is 420px wide, as before.
- `dismissible={false}` removes the close button and stops Escape and a click
  or focus outside from closing the drawer; close it through `open` and
  `onOpenChange`, usually from a button in the footer. In development, a
  non-dismissible drawer with no footer and no actions logs a warning.

Change in behaviour: a left or right drawer is never wider than the screen.
A `width` or `size` wider than the viewport is capped at the viewport width.

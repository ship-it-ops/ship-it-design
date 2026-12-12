---
'@ship-it-ui/ui': patch
---

A clickable `Card` (one with `onClick`, or `interactive`) is now operated
through a real, empty `<button>` stretched over the card, with the focus ring
other controls use. The mouse still lands on the card's content, so text stays
selectable and a click anywhere on the card reaches `onClick` as before.

Changes in behaviour:

- A clickable card with `actions` stays a clickable card and stays reachable
  by keyboard. It used to drop its role and tab stop and log a warning; the
  warning is gone, and the actions are separately operable controls beside the
  card's button.
- A screen reader announces the card by its title and description, not by all
  of its text. A caller's `aria-label` or `aria-labelledby` names the button
  instead, and moves off the root along with `aria-describedby`. A card with
  no title and no label is still named by its text.
- Keyboard focus lands on the inner button, so the card's root no longer takes
  `focus()` or matches `focus-visible:` classes. Put a focus style of your own
  in `has-[:focus-visible]:` or `focus-within:` classes, and focus the card's
  button to move focus to the card.
- A click on a control inside the card (an action, a link or input in the
  body, an item in a menu opened from the card) no longer also fires the
  card's `onClick`.
- A clickable card's root is `position: relative`, so an absolutely
  positioned child is positioned against the card.
- `onActivate` is called for an activation that did not come from a pointer:
  the keyboard, assistive technology or a programmatic click. A mouse click
  calls `onClick`.

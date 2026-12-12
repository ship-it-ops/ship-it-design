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
  no title and no label is still named by its text, including the text of its
  `actions`, so give such a card a `title` or an `aria-label`.
- A caller's other `aria-*` attributes (such as `aria-pressed` or
  `aria-expanded`) and `tabIndex` now go to the card's button, so a card
  given `aria-pressed` is announced as a toggle button. Five that describe the
  whole card stay on its root: `aria-hidden`, `aria-live`, `aria-atomic`,
  `aria-relevant` and `aria-busy`. A widget `role` (`button`, `checkbox`,
  `link`, `menuitem`, `menuitemcheckbox`, `menuitemradio`, `option`, `radio`,
  `switch`, `tab` or `treeitem`) goes to the button with its state, so
  `role="radio"` with `aria-checked` is still one radio; any other `role`
  stays on the root, as do `id`, `className`, `data-*` attributes and event
  handlers. A card that is not clickable keeps them all on its root, as before.
- The focus ring is drawn on the card itself, around the whole card, so an
  `overflow-hidden` on the card no longer clips it. The card's own shadows
  still show beside it.
- Keyboard focus lands on the inner button, so the card's root no longer takes
  `focus()` or matches `focus-visible:` classes. Put a focus style of your own
  in `has-[:focus-visible]:` or `focus-within:` classes, which restyle or
  replace the default focus ring, and focus the card's button to move focus to
  the card.
- Inside a `<label>`, a click on the card's text reaches `onClick` once, with
  `defaultPrevented` true, and does not reach another control in the same
  label, so name that control with `htmlFor`.
- A click on a control inside the card (an action, a link or input in the
  body, a slider, an item in a menu opened from the card) no longer also fires
  the card's `onClick`. A custom control that is not a native control or a
  standard ARIA widget can carry `data-interactive` to get the same treatment:
  a click on it does not activate the card, or follow the link of a table row
  around it. `Slider` carries it, so a click anywhere on a slider, its track
  included, stays with the slider.
- A clickable card's root is `position: relative`, so an absolutely
  positioned child is positioned against the card.
- `onActivate` is called for an activation that did not come from a pointer:
  the keyboard, assistive technology or a programmatic click. A mouse click
  calls `onClick`.

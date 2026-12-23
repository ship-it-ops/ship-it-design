---
'@ship-it-ui/ui': patch
---

Adds `RecordCard`, which shows one record, such as a service, an order or a person, as a card: a
`title` with an optional `subtitle`, a leading `media`, a `status` and `actions` in the header row,
then a `description`, a body and a `footer`. The title is a level-3 heading by default (`titleAs`
gives another level) and is the record's one control: a link with `href`, rendered through the
app's `LinkProvider`, or a button with `onClick`, never both. A click anywhere else on the card is
passed to the title, except a click on an action or another control, on a record with a link or a
button of its own nested in the body, a modified click and one that ends a text selection. A card
with a link or a button carries `data-interactive`, so a clickable `Card`, a linked `DataTable` row
or another record around it leaves a click on the card to the card. `href` or `onClick` may be
`undefined`, which leaves a plain card. `current` marks the record the user is looking at, with
`aria-current` on the title, or on the card when it has no control, and an accent border.

`titleLines` (`1` by default, `2`, `3` or `'all'`) sets how many lines the title may take before it
is cut off with an ellipsis.

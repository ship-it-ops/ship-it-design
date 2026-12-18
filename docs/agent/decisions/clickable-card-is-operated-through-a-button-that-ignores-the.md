---
type: decision
status: active
created: 2026-12-11
updated: 2026-12-17
summary: A clickable Card keeps its div root and onClick; an empty inner button (pointer-events-none) serves the keyboard and screen readers, and the mouse reaches the content as before. Do not make the root a button, stretch a…
paths: [packages/ui/src/components/Card/Card.tsx, packages/ui/src/utils/interactive-target.ts]
---

# A clickable Card is a div with an inner button that ignores the pointer

## Context

A Card given `onClick` used to render `<div role="button" tabIndex={0}>` with a
key handler. With `actions` inside it, that is a button within a button (axe:
nested-interactive), so the card dropped its role and could not be reached by
keyboard at all. Rebuilt on 2026-12-11 in [[component-behaviour-additions]],
which the maintainer approved; the shape below is what three rounds of review
and a browser check left standing.

## Decision

- The root stays a `div` (same ref type) and keeps `onClick`, so existing
  callers and the prop's type hold.
- An interactive card renders, as its first child, an empty
  `<button type="button" data-card-activator>` with
  `pointer-events-none absolute -inset-px`. The keyboard and assistive
  technology operate the card through it; its click bubbles to the root.
- The mouse never hits that button, so a click lands on what the user sees and
  reaches the root by bubbling, text stays selectable, and links and controls
  in the card keep working.
- The root's handler ignores a click that started on another control, decided
  by `clickStartedOnInteractive` (`packages/ui/src/utils/interactive-target.ts`):
  native controls, the ARIA widget roles, anything marked `data-interactive`,
  and anything that reached the handler through a portal. DataTable's row links
  use the same helper.
- The button is named by the caller's `aria-label` or `aria-labelledby`, else by
  the title, else by the root (all the card's text). No wrapper is added around
  the children, so a caller's layout classes on the root still lay them out.
- The caller's `aria-*` props and `tabIndex` go to the button, except the ones
  that describe the whole card (`aria-hidden`, `aria-live`, `aria-atomic`,
  `aria-relevant`, `aria-busy`), which stay on the root.
- The focus ring is drawn on the root
  (`has-[>[data-card-activator]:focus-visible]:ring-[3px]`), because a ring on
  the button is clipped by a caller's `overflow-hidden`.
- A click with `detail` 0 (keyboard, assistive technology, `element.click()`)
  calls `onActivate` when the caller gave one; otherwise `onClick`.
- Inside a `<label>` whose control is the card's button, the handler cancels the
  click on the card's text, or the label would forward it and the card would
  fire twice.

## Alternatives Considered

- **The root as a `<button>`:** a button may hold only phrasing content, the
  actions would nest inside it, and the ref type changes.
- **A stretched button that takes the pointer, with the actions raised above
  it** (ListingCard's shape): it swallows clicks on every link and control in
  the card's body and footer, and the text cannot be selected.
- **A wrapper around the content to name the button:** it breaks cards whose
  `className` lays out their children with `flex` or `grid`.

## Consequences

Changes an existing app sees, all in the plan's "Visible changes": a focus ring;
the card announced by its title; keyboard focus on the inner button, so
`focus()` on the root or `focus-visible:` classes on it no longer act; a click
on a control inside the card no longer also fires the card.

Not checked: how iOS VoiceOver and TalkBack activate a button that ignores the
pointer, and how WebKit names a button labelled by an ancestor that contains it.

Review rounds after the plan was approved added three things to the public
contract that the plan did not name: `onActivate`, the `data-card-activator`
attribute on the inner button, and `data-interactive`
(`packages/ui/src/utils/interactive-target.ts`), which marks a control whose
clicks a card or a linked row must leave alone. An audit of the branch on
2026-12-17 put them to the maintainer, who accepted them as public API
("Sounds good"), with the touch screen-reader check above still to be done by a
person before the release.

## Revisit Triggers

- A screen reader on a touch device fails to activate the card.
- A caller needs the card's root itself to take focus.

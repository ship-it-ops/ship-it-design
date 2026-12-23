---
type: scar
status: active
created: 2026-12-13
updated: 2026-12-15
summary: Giving a control outline-none and a ring-[3px] focus ring? Forced colours (Windows High Contrast) drop box-shadows, so it shows no focus. Add focus-visible:outline-hidden; plain outline-hidden draws a permanent outline…
paths:
  [
    packages/ui/src/components/Tag/*,
    packages/ui/src/components/Chip/*,
    packages/ui/src/patterns/RecordCard/*,
    packages/ui/src/patterns/RecordRow/*,
  ]
---

# A box-shadow focus ring vanishes in forced colours

## What happened

The filters-and-records plan (2026-12-13) gave the `Tag` and `Chip` remove buttons a focus ring in the house style: `outline-none` plus `focus-visible:ring-[3px] focus-visible:ring-focus-ring`. The accessibility reviewer emulated forced colours in Chromium and found that the focused button then showed nothing at all. Before the change the button had no `outline-none`, so the browser's global `:focus-visible` outline (from `globals.base.css`) was visible there. The change made things worse in that mode. The record titles had the same gap: their ring is a box-shadow on the record's root.

## Why

Forced-colours mode removes `box-shadow`, and Tailwind's `ring-*` utilities are box-shadows. An element with `outline: none` and a shadow ring therefore has no focus indicator in that mode.

## What to do

- Since the plan `forced-colours-focus-outline`, an unlayered rule in `globals.base.css` (`@media (forced-colors: active) { :focus-visible:not([tabindex='-1']) { outline-style: solid; } }`) gives every Tab-reachable control the base layer's focus outline in forced colours, `outline-none` or not. A new control needs per-element work only when a container draws its indicator (move the outline there, and give the control `forced-colors:!outline-none`), an ancestor clips it (pull it inside with a negative `outline-offset`), or it uses `forced-color-adjust: none` (give it a system-colour outline). The bullets below describe those cases and the classes that predate the rule.
- Next to `outline-none` and a ring, add `focus-visible:outline-hidden`. Tailwind 4's `outline-hidden` sets `outline-style: none` normally, and `outline: 2px solid transparent; outline-offset: 2px` inside `@media (forced-colors: active)`. Forced colours repaint a transparent outline in a system colour, so it shows.
- Keep the `focus-visible:` prefix (or put it under the same focus selector as the ring). Plain `outline-hidden` applies in forced colours whether or not the element has focus, so every button would carry a permanent outline and focusing one would change nothing. The fix agent found this by compiling both forms with Tailwind 4.3.3.
- For a ring drawn on a container through `:has(... :focus-visible)`, put `outline-hidden` under the same selector. Inside a list that hides its overflow, add a negative `outline-offset` so the outline sits inside the row (see `RecordRow`).
- If the element also has `forced-color-adjust: none` (for example a checked item drawn in `Highlight`), the browser no longer repaints the transparent outline that `outline-hidden` draws, so it stays invisible. Give that state an outline colour that is a system colour, which survives `none`: `SegmentedControl` uses `forced-colors:data-[state=checked]:focus-visible:outline-[CanvasText]` (`8536d65`). Add `forced-colors:transition-none` where the element eases its colours, or the outline fades in from the item's own colour (`5847c03`). Updated 2026-12-15.

- An element that also carries plain `outline-none` loses the forced-colours outline: Tailwind emits `.outline-none` after `.outline-hidden` and its forced-colours rule, at the same specificity, so it wins. Give an item one or the other, never both (CommandPalette's active option, `84c79f2`). Variant forms such as `data-[highlighted]:outline-hidden` come later in the CSS and are safe. Updated 2026-12-15.

## Closed

The plan `forced-colours-focus-outline` closed the gap this note left open: every `Button` in the package, and the other controls that use `outline-none` plus a ring, now show the forced-colours focus outline.

---
type: decision
status: active
created: 2026-12-16
updated: 2026-12-16
summary: 'Keyboard focus in forced colours comes from one unlayered @media (forced-colors: active) rule in globals.base.css; per-element outline-hidden only where a container draws the indicator, an ancestor clips it, or forced-c…'
paths: [packages/ui/src/styles/globals.base.css]
---

# Forced-colours focus comes from one unlayered rule in globals.base.css

## Context

Most controls draw keyboard focus as `outline-none` plus a `ring-*` box-shadow. Forced colours (Windows High Contrast) drop box-shadows, so in that mode 538 focused controls on 78 of the 146 docs pages showed nothing (measured in Chrome's emulation during planning). The base layer's `*:focus-visible` outline in `globals.base.css` cannot help: Tailwind's `outline-none` sits in the later `utilities` layer and wins. Until then the fix had been per element, `focus-visible:outline-hidden` beside the ring ([a-shadow-focus-ring-vanishes-in-forced-colours](../scars/a-shadow-focus-ring-vanishes-in-forced-colours.md)), applied in 24 files.

## Decision

The maintainer chose, at the planning checkpoint of [forced-colours-focus-outline](../plans/forced-colours-focus-outline.md) on 2026-12-15, "Global rule + fixes": one rule outside every layer, `@media (forced-colors: active) { :focus-visible:not([tabindex='-1']) { outline-style: solid; } }`, which turns the base layer's outline back on for every Tab-reachable focused element, the consumers' own controls included. Per-element work is kept for what the rule cannot do: a container that draws the indicator (`outline-hidden` under the container's focus variant, `forced-colors:!outline-none` on the control), an ancestor that clips the outline (pull it inside with a negative `outline-offset`), and an element with `forced-color-adjust: none` (a system-colour outline). The 24 existing per-element fixes stay.

## Alternatives considered

- `focus-visible:outline-hidden` (or the variant matching the ring) at all 56 sites that lacked it, with a source-scanning guard per package: rejected. The clipping fixes were needed anyway, the guard could only see rings, and consumers' own controls stayed uncovered.
- A custom `@utility focus-ring` bundling the ring and the fallback, and moving every site to it: rejected. New vocabulary tailwind-merge must learn, and it touches the already-fixed files too.
- The same global rule with `!important` in the base layer: rejected by the design challenge. It would override every component's and consumer's choice, put outlines on containers focused only from script, and leave no opt-out short of their own `!important`.

## What would change this

A consumer who imports Tailwind's utilities into a separate, later layer of their own (the rule then loses to `outline-none` there); a browser whose forced-colours mode stops repainting outlines; or a request to let consumers opt out without `!important`.

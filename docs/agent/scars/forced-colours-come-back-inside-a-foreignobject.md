---
type: scar
status: active
created: 2026-12-15
updated: 2026-12-15
summary: 'Turning forced colours off for a drawing with forced-color-adjust: none? The browser sets it back to auto on foreignObject, so HTML labels inside take the system text colour again. Say none for foreignObject too, and ch…'
paths: [packages/markdown/src/mermaid/MermaidDiagram.tsx]
---

# forced-color-adjust: none on an SVG does not reach HTML inside its foreignObject

## What happened

`MermaidDiagram` keeps a diagram's own colours in forced colours (`forced-color-adjust-none` on the drawing area). An accessibility review found the node labels black on a near-black node. The first fix put the theme's text colour on the area (`text-text`) and tested the class name. In Chrome, with forced colours emulated, the labels were still black.

## Cause

Mermaid draws most labels as HTML inside a `foreignObject`. Chrome's own stylesheet sets `forced-color-adjust: auto` on `foreignObject`, so the property stops inheriting there and the HTML inside is forced again: `color` becomes the system's text colour. Computed in Chrome: `svg` and `g` had `preserve-parent-color`, `foreignObject` and everything in it had `auto`.

## What to do

Say it again for that element: `[&_foreignObject]:forced-color-adjust-none` on the drawing area (commit `a16e875`). `forced-color-adjust` inherits, so the label's own elements follow.

## How it was confirmed

`playwright-core` with `forcedColors: 'active'` and `colorScheme` light and dark, on the built docs: the label's computed colour is the theme's text colour (`rgb(237, 237, 239)`) on the theme's node in both; before the fix it was `rgb(0, 0, 0)` under a light system scheme.

## Tripwire

A test that checks a class name cannot see this. Anything about forced colours needs one look in a browser with forced colours on, under both system schemes: with a dark system scheme the forced text is white, and the fault hides.

---
'@ship-it-ui/tokens': patch
---

`typography.lineHeight` in `ship-it.config.ts` now also takes the type steps, for example `lineHeight: { body: 1.6, h2: 1.2 }`. The `text-*` class of each step you set then uses that line height, and a `leading-*` class on the same element still wins. Nothing changes until you set a step.

When you set a step, import the generated file from the stylesheet that imports `globals.css`, not from a script: Tailwind reads the line heights only there. Components that use the class of that step take the line height too, so rows and controls without a fixed height can grow.

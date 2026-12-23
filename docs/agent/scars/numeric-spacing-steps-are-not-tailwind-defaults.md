---
type: scar
status: active
created: 2026-12-10
updated: 2026-12-10
summary: Writing `h-5`, `h-6`, `h-8` (or `w-`, `p-`, `gap-`, `translate-x-` with 5, 6 or 8)? They resolve to 22, 28 and 40px from the token scale, not Tailwind’s 20, 24 and 32. For a fixed size use a bracket value or a step with…
paths: [packages/tokens/src/spacing.ts, packages/ui/src/styles/globals.base.css]
---

# The numeric spacing steps 5, 6 and 8 are 22, 28 and 40px here, not 20, 24 and 32

## What Happened

The spacing tokens are a 4px base with an irregular ramp
(`packages/tokens/src/spacing.ts`): steps 1 to 4 are 4, 8, 12 and 16px, then
step 5 is 22px, step 6 is 28px and step 8 is 40px; there is no step 7.
`packages/ui/src/styles/globals.base.css` bridges exactly those steps as
`--spacing-1` … `--spacing-8`, so the Tailwind classes built on them read the
tokens: `h-5` is `height: var(--space-5)`, which is 22px. Every other number
falls back to Tailwind's own `calc(var(--spacing) * n)` with a 4px base, so
`h-7` is 28px, `h-9` is 36px and `h-10` is 40px.

Found on 2026-12-10 while measuring control sizes for the size-and-density
plan, by compiling the classes with the repository's stylesheet instead of
reading them. `h-8` compiled to `height: var(--space-8)`. Several components
were written as if the steps had Tailwind's default values:

- `Chip` at touch density is `h-8`: 40px tall, and its own comment says 32px.
- `Switch` medium track is `h-5 w-9`: 22px by 36px around a 16px thumb.
- `InlineEdit` small is `h-6` and medium is `h-[28px]`: both 28px; large is
  `h-8`, 40px.
- `NumberInput` medium stepper is `w-8`: 40px, the same as large (`w-10`).
- Also `SwatchGroup` (`h-6 w-6`, `h-8 w-8`), `Stepper` and `FileChip`
  (`h-6 w-6`), `Spinner` large (`h-5 w-5`), the `ListingCard` favourite button
  and the graph editor's Add button (`h-8`), and `AskBar`'s touch caret
  (`h-5`).

Nothing was changed: these are what users see today, and whether each one is
a defect is the maintainer's call (see [[spacing-step-sizes-to-audit]]).

## Tripwire

Before writing a numeric step 5, 6 or 8 on a sizing or spacing utility, decide
whether you mean the token (22, 28, 40px) or a fixed size. For a fixed size
write the bracket value (`h-[32px]`), or a step the scale does not define.
When a size matters, compile the class and read the declaration: the test
helper pattern in `packages/ui/src/styles/globals.test.ts` does this.

Do not trust a pixel value inferred from a class name, in a review or in an
agent's report. A read-only sweep on 2026-12-10 reported the Switch track as
20px and the touch Chip as 32px from the class names alone.

## Why It Hurt

The class names are valid Tailwind and look right to anyone who knows
Tailwind's default scale, so neither a reviewer nor a test catches the
difference. jsdom does not compute the CSS, so component tests cannot see it
either.

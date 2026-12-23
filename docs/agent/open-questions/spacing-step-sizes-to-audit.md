---
type: open-question
status: active
created: 2026-12-10
updated: 2026-12-10
summary: Eleven components size themselves with `h-5`, `h-6`, `h-8` or `w-8`, which are 22, 28 and 40px here. Some look unintended (touch Chip 40px, documented 32px). The maintainer decides which to change; nothing was changed
paths:
  [
    packages/ui/src/components/Chip/Chip.tsx,
    packages/ui/src/components/Switch/Switch.tsx,
    packages/ui/src/components/InlineEdit/InlineEdit.tsx,
    packages/ui/src/components/NumberInput/NumberInput.tsx,
  ]
---

# Which components that use spacing steps 5, 6 or 8 as sizes are wrong?

## Context

The numeric spacing steps 5, 6 and 8 resolve to the token scale's 22, 28 and
40px, not to Tailwind's 20, 24 and 32px (see
[[numeric-spacing-steps-are-not-tailwind-defaults]]). Measured on 2026-12-10
by compiling the classes, these components use one of those steps as a fixed
size:

| Component                     | Class                | Renders                               | What the code suggests                |
| ----------------------------- | -------------------- | ------------------------------------- | ------------------------------------- |
| Chip, touch density           | `h-8`                | 40px tall                             | its comment says 32px                 |
| Switch, medium track          | `h-5 w-9`            | 22 by 36px, around a 16px thumb       | 20px, which would leave 1px all round |
| InlineEdit, small             | `h-6`                | 28px, the same as medium (`h-[28px]`) | 24px                                  |
| InlineEdit, large             | `h-8`                | 40px                                  | 32px                                  |
| NumberInput, medium stepper   | `w-8`                | 40px, the same as large (`w-10`)      | 32px                                  |
| SwatchGroup, small and medium | `h-6 w-6`, `h-8 w-8` | 28 and 40px                           | 24 and 32px                           |
| Stepper dot, FileChip plate   | `h-6 w-6`            | 28px                                  | 24px                                  |
| Spinner, large                | `h-5 w-5`            | 22px                                  | 20px                                  |
| ListingCard favourite button  | `h-8 w-8`            | 40px                                  | 32px                                  |
| Graph editor Add button       | `h-8`                | 40px                                  | 32px                                  |
| AskBar caret, touch           | `h-5`                | 22px                                  | 20px                                  |
| CopilotMessage avatar         | `h-6 w-6`            | 28px                                  | 24px                                  |

The maintainer decided the first two rows on 2026-12-11 ("Fix Chip and
Switch"): the plan
[size-tokens-and-density-scope](../plans/size-tokens-and-density-scope.md)
first records every size as it renders, then its task T22 sets the touch Chip
to 32px and the medium Switch track to 20px, and corrects the touch medium
Switch thumb's travel from 22px to 20px (`translate-x-5`, the same cause: at
22px the thumb overlapped the track's edge by 1px). The other rows are
unchanged and still open.

## Tried

Nothing else was changed. Changing any of the remaining rows is a visible
change to a default rendering.

## Open

For each remaining row (InlineEdit, NumberInput's stepper, SwatchGroup,
Stepper, FileChip, Spinner, the ListingCard favourite button, the graph
editor's Add button, AskBar's caret, CopilotMessage's avatar): is the rendered
size intended, or should the component get the size its code suggests? The fix
for each is a bracket value in the component.

## Answer

Partly answered on 2026-12-11: Chip and Switch are fixed by T22 of the plan
above. The rest: not answered. Owner: the maintainer.

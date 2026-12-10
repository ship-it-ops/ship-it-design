---
'@ship-it-ui/ui': patch
---

`cn()` now knows the design system's token-named utilities, so touch-density
variants render what their source declares.

Before, `cn()` read `text-m-body` and the other token font sizes as text
colours and dropped any real text colour beside them, and it did not see
`rounded-base`, `rounded-m-tab`, `h-touch` and the other token radii and
spacing as conflicting with Tailwind's own, so the compiled CSS order decided
which one applied. Now the later class wins, as it does for Tailwind's own
utilities. With `density="touch"`:

- **Button, medium size**: keeps its text colour (`primary`, `destructive` and
  `success` use the on-accent colour again, `link` the accent colour) and has
  10px corners instead of 8px.
- **Input, every size**: 12px corners instead of 8px.
- **Chip**: its label is 12px (the mobile mono size) instead of inheriting the
  surrounding font size.
- **SearchInput**: the typed text uses the text colour instead of inheriting it.

In `@ship-it-ui/shipit`, which uses `cn()`:

- **CopilotMessage** (chat layout): the user bubble's text is 15px instead of
  inheriting the surrounding font size.
- **AskBar** (touch): the field's text uses the text colour instead of inheriting
  it. Its `leading-[1.5]` is now dropped in favour of the font size, as it
  already was on desktop, so the field's line height follows the page.

A class you pass in `className` still overrides the component's own, and now
does so for token-named sizes, radii and spacing too.

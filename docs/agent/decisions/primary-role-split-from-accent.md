---
type: decision
status: active
created: 2026-12-10
updated: 2026-12-10
summary: Filled actions and control on-states read `primary`/`on-primary`; `accent` is never a CSS color (text uses `accent-text`, focus uses `focus-ring`); `info` is its own role
paths: [packages/tokens/src/color.ts, packages/ui/src/styles/*, packages/ui/src/components/Button/*]
---

# The action colour is `primary`; `accent` is for marks only

## Context

One `accent` role was button fill, checked-control fill, text colour, focus
border and indicator at once. A brand whose action colour differs from its
accent, or whose accent is too light to be text, could not be expressed
through `ship-it.config.ts`. The plan
[branded-consumer-theming-and-links](../plans/branded-consumer-theming-and-links.md)
splits the role. The maintainer chose the names at the planning checkpoint on
2026-12-10 ("Use those names": `primary` / `onPrimary`, `info`, `heading`) and
accepted the visible shifts this causes.

## Decision

- `primary` and `onPrimary` are the fill and text of filled actions (Button,
  IconButton, SplitButton, FAB, the TabBar centre action) and of a control's
  "on" or selected state (Checkbox, Switch, Radio, Slider range, a selected
  calendar day, selection rings). Both default to aliases of the accent family
  (`var(--color-accent)`, `var(--color-on-accent)`), the same trick `focusRing`
  uses, so nothing changes until a consumer sets them.
- `accent` is for marks: dots, underlines, progress bars, carets, count badges
  on an active row. It is never set as a CSS `color`. Accent-coloured text and
  informational glyphs use `accent-text`. A text-entry control's focus border
  uses `focus-ring`.
- `info`, `infoFg` and `infoText` are a status role like `ok`, `warn` and
  `err`, aliasing the accent family by default.
- Destructive and success fills use `err-fg` and `ok-fg`, not `on-accent`.
- Source-scan tests in `packages/ui/src/styles/` and `packages/shipit/src/`
  enforce each rule.

## Alternatives Considered

- **Leave accent as a text colour and require a text-safe accent**: rejected.
  Light or saturated brand colours are common and would be unusable.
- **Per-component CSS variables for the button fill**: rejected. It adds a
  third token layer per component for one decision.
- **Rename the mark uses instead (keep `accent` as the action colour)**:
  rejected. Mark uses outnumber action fills several times over.

## Consequences

- A new component picks by role: something pressed, or a control's state, is
  `primary`; a mark is `accent`; accent-coloured text is `accent-text`.
- `shipit build-tokens --check` measures `primary` at 3:1 against surfaces and
  `onPrimary` on `primary` at 4.5:1. It does not measure `accent` against a
  surface, by design.
- Status colours used as text (`text-ok` and siblings) still read the base
  role, not the `-text` token. That is a known follow-on.

## Revisit Triggers

- A consumer needs a second action colour (for example a secondary brand
  button fill).
- The status-as-text follow-on lands and the Badge variants can be made
  uniform.

## Related

- [branded-consumer-theming-and-links](../plans/branded-consumer-theming-and-links.md)
- [dark-first-oklch-theming](dark-first-oklch-theming.md): its revisit trigger named this split
- [theme-tokens-resolution-chain](../patterns/theme-tokens-resolution-chain.md)

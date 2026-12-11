---
type: decision
status: active
created: 2026-12-10
updated: 2026-12-10
summary: Density-dependent sizes are tokens with a comfortable and a touch value, picked by the nearest `data-density` (`comfortable`, `touch`, `auto`). Read them as `h-[var(--control-h-md)]`; never add a second column of touch…
paths:
  [
    packages/tokens/src/density.ts,
    packages/tokens/src/emit-css.ts,
    packages/ui/src/components/Button/*,
    packages/ui/src/components/Input/*,
  ]
---

# Density is a `data-density` scope that switches size tokens; the prop only sets that scope

Proposed in the plan
[size-tokens-and-density-scope](../plans/size-tokens-and-density-scope.md),
written 2026-12-10. It is the plan's approach, not yet built when this note
was written; check the plan's Status section for whether the maintainer
approved it and whether it has landed.

## Context

Touch density was a prop, `density?: 'comfortable' | 'touch'`, on eleven
components, each holding two columns of literal size classes. Nothing set it
for a page, nothing followed the pointer type, a consumer could not change a
control height from config, and a control with no such prop (a Select beside
an Input) stayed small. The hand-off asked for "one page-level setting".

## Decision

- Every size that differs between the two densities is a token in
  `packages/tokens/src/density.ts` with a `comfortable` and a `touch` value.
- The default stylesheet declares one resolved variable per token
  (`--control-h-md`) in three rules: comfortable on `:root`,
  `[data-density='comfortable']` and `[data-density='auto']`; touch on
  `[data-density='touch']`; touch again on `[data-density='auto']` under
  `@media (pointer: coarse)`. Each declaration reads an optional source
  variable and falls back to the token's default:
  `--control-h-md: var(--density-comfortable-control-h-md, 32px)`.
- The source variables (`--density-comfortable-…`, `--density-touch-…`) are
  never declared by the default stylesheet. Declaring them on `:root` would
  fix every aliased default (`var(--radius-md)`) at the root; as a fallback,
  the alias is read on the element that carries the scope.
- Components read the resolved variable with bracket classes:
  `h-[var(--control-h-md)]`, `text-[length:var(--control-text-md)]`. Bracket
  classes always generate CSS and merge correctly without being registered in
  `cn()`.
- The `density` prop has no default. When given, the component renders
  `data-density` on its own root, so the value applies to it and to the
  controls inside it. `density="comfortable"` inside a touch scope renders
  comfortable, because the nearest scope wins by the cascade.
- A consumer sets the source variables, on `:root` in CSS or with the config
  key `density.comfortable` / `density.touch`. For one region: give it
  `data-density` and set the variables there, or set a resolved variable
  (`--control-h-md`) directly on it.
- Layout that differs on touch (Topbar's back button and heading level,
  SearchInput's width and hint, AskBar's and CopilotMessage's mobile layout)
  stays on the prop. Layout follows the viewport, which the app decides;
  target size follows the pointer.

## Alternatives Considered

- **A Tailwind variant** (`touch:h-touch`) keyed on a `data-density`
  ancestor: rejected. A selector cannot say "the nearest density ancestor
  wins": `[data-density='touch'] *` also matches inside an explicitly
  comfortable region, and `:not()` chains fail at three levels. Confirmed by
  compiling it with Tailwind 4.3.3. It also leaves touch values out of reach
  of the config.
- **A React context**: rejected. `auto` would need `matchMedia`, which cannot
  run during a server render (see [[hydration-theme-mismatch]]), and
  portalled content would need the context provided again.
- **CSS `@scope` or container style queries**: rejected for now. `@scope`
  needs Firefox 146 and style queries are missing in Firefox 128, both above
  Tailwind 4's own floor.
- **A prop that sizes only the component, not its contents**: rejected. Every
  component with a slot would need a second column of classes reading the
  source variables, which is the duplication this decision removes.

## Consequences

- A control inside `<Card density="touch">` becomes touch-sized. Before, it
  stayed comfortable unless given the prop too.
- Content portalled to `body` (dialogs, menus, popovers) takes the
  document's density, not that of the region it was opened from. The same
  limit as [[nested-theme-scopes-over-inverse-tokens]]. For a whole app the
  attribute goes on `<html>`.
- The exported `buttonStyles`, `iconButtonStyles` and `cardStyles` accept
  `density` but return the same classes for either value.
- A new density-aware control adds its tokens to `density.ts` and reads them;
  it needs no density prop of its own to follow a scope.
- The general type scale does not switch with density. Only control text does.
- A radius or type token overridden in CSS on a region that has no
  `data-density` no longer reaches the density-aware controls inside it.
- A composite with no touch design that frames a density-aware control
  tightly holds its contents at comfortable with `data-density="comfortable"`
  on its root (PhoneInput). Other composites let the controls inside them grow.
- Keyboard hints are hidden by pointer type (`pointer-coarse:hidden`), not by
  density: they are about keyboards.

## Revisit Triggers

- `@scope` or style queries reach the browser floor: a variant could then
  replace the per-component tokens.
- A consumer needs layout, not only size, to follow the pointer.
- The token table grows past what one file can keep readable.

---
type: decision
status: active
created: 2026-12-10
updated: 2026-12-10
summary: A text size in a component is a scale utility (`text-caption`, `text-body-sm`, `text-body`, `text-title-sm`…), never `text-[12px]`. An icon glyph (`×`, `▾`, `✓`) or a size the scale lacks keeps its pixel literal, listed…
paths:
  [
    packages/tokens/src/typography.ts,
    packages/ui/src/styles/font-size-literals.test.ts,
    packages/shipit/src/font-size-literals.test.ts,
  ]
---

# Words read the type scale; an icon drawn as a character keeps a pixel size

Proposed in the plan
[size-tokens-and-density-scope](../plans/size-tokens-and-density-scope.md),
written 2026-12-10. Check the plan's Status section for whether it was
approved and has landed; the guard tests named above exist only after it has.

## Context

Components wrote 327 font sizes as pixel literals and none used the type
scale, so a consumer's `typography.fontSize` override changed nothing. About
thirty of those literals do not size words: they size a character used as an
icon (a close `×`, a caret, a check mark, a menu button) or a glyph on a
plate.

## Decision

- The scale has a step for every size words use in components: eyebrow 10px,
  mono 11, caption 11, bodySm 12, body 13, titleSm 14, bodyLg 15, title 16,
  h4 18, h3 22, h2 28, h1 34, then the display sizes.
- Words take the step of their size. At 11px, monospace text takes `mono`
  and everything else takes `caption`.
- An icon drawn as a character, an icon slot, and a size the scale does not
  have (9, 17, 20, 26, 40, 44px) keep a pixel literal. Each is listed in the
  guard test's allow-list with its reason.
- A size read from a variable is written `text-[length:var(--name)]`. The
  guard rejects `text-[var(--name)]`, which compiles to a colour.

## Alternatives Considered

- **Put glyphs on the scale too** (a 18px close button as `text-h4`):
  rejected. A consumer who resizes headings would resize close buttons and
  carets with them; they are icon sizes that happen to be written as font
  sizes.
- **An icon-size token family**: not now. Nothing asks for it, and the sizes
  in use (10, 11, 14, 15, 16, 18, 20, 22, 28, 40px) do not form a ramp.
- **A 9px step**: rejected. Six section labels at 9px moved to 10px, the size
  the other twelve such labels use; two 9px graphics stay literal.

## Consequences

- Roles that use different sizes still do (menu items at 12 and 13px,
  surface titles at 14, 15 and 16px). The sweep changed how sizes are
  written, not which size a component uses.
- A new component that needs a text size picks a step. If none fits, add a
  step to the scale; do not add a literal.

## Revisit Triggers

- Icons stop being characters (an icon component with a size prop replaces
  them): the allow-list should then shrink to the off-scale sizes.

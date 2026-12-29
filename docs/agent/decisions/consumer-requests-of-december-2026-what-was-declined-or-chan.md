---
type: decision
status: active
created: 2026-12-28
updated: 2026-12-28
summary: 'A branded consumer sent 74 requests on 2026-12-24. Read this before reopening one: peer ranges, a public FieldBoundary, hiding a 0 badge, putting a dropped card back, a 44px area on inline links and publishing the test…'
paths:
  [
    packages/ui/src/patterns/Sidebar/Sidebar.tsx,
    packages/boards/src/*,
    packages/ui/src/components/TextLink/*,
    packages/ui/src/test/setup.ts,
    packages/ui/src/components/Field/*,
    packages/tokens/src/check.ts,
    packages/icons/src/*,
  ]
---

# Consumer requests of December 2026: what was declined or built differently, and why

## Context

On 2026-12-24 a branded consumer that is moving onto `@ship-it-ui/*` sent 74
requests (one withdrawn). All were read against `main@5d94809` on 2026-12-28.
Most are being built, in nine plans that land on one branch and are published
in one release (the maintainer's choice, 2026-12-29); the plans under
`docs/agent/plans/` carry those. This note records the asks that were declined
or are built differently from how they were asked, because nothing else will say
why, and the same ask is likely to come again.

Who decided: the maintainer was shown each item below as a recommendation on
2026-12-28 and replied "Go ahead and move forward with what you believe is best
to accomodate" the consumer "as well as other projects that leverage our DS".
The reasons are the agent's, from reading the code.

## Decision

Declined:

- **Peer ranges between the packages.** Internal peers stay exact while versions
  are `0.0.x` ([internal-dep-cascade-on-publish](internal-dep-cascade-on-publish.md)):
  a caret range on `0.0.x` equals an exact one, and a wider range would promise
  a compatibility no test checks, since any patch here may change behaviour.
  Consumers get a written upgrade path instead: every package together.
- **Exporting `FieldBoundary`.** It stays internal, as the field plan chose. A
  composite gives its inner control its own `id`.
- **Hiding a `0` badge on `NavItem`.** `Tabs` and `SectionNav` document that `0`
  shows "0", and the collapsed rail keeps a zero's words on purpose. What is
  fixed is the empty pill drawn for `false` and `''`
  (`packages/ui/src/patterns/Sidebar/Sidebar.tsx:129`), so a caller can write
  `badge={count > 0 && count}`.
- **Putting a card back when it is dropped on a column that takes no drops.** It
  goes to the nearest open column: documented, and pinned by a test in
  `packages/boards/src/Board.test.tsx`. A check the app supplies for whether a
  move is allowed is built instead, and the menu leaves out what it refuses.
- **A 44px tap area on an inline `TextLink`.** In running text the area would
  cover the lines above and below and take their taps; WCAG 2.5.8 exempts links
  in a sentence. `BackLink`, which stands alone, gets one.
- **A larger small `Button` (36px) or `Chip` (32px) under touch density.** Both
  values were chosen on 2026-12-11, and a brand can set
  `density.touch.controlHSm` and `density.touch.chipH`.
- **Request numbers in changesets.** The request list is private. A changeset
  describes the change; the consumer is told privately which release answers
  which request.

Built differently:

- **The published jsdom test setup** is a new dependency-free entry with the
  browser stubs, not `packages/ui/src/test/setup.ts`, which imports vitest,
  vitest-axe and Testing Library and patches `console.error`.
- **Icons are split additively.** Per-glyph modules and a logos subpath are
  added; the package root keeps every icon, logos included, until 1.0, because
  `shipit`, `map`, `graph-editor`, `cytoscape` and other apps look icons up by
  name at run time.
- **`Textarea`, `Combobox` and the date pickers do not move onto the field size
  tokens at the default density.** That would change their size in every app
  (the maintainer did not choose it on 2026-12-11). They get a touch height
  whose default-density value is `auto`, and an opt-in `size`.
- **The contrast check for status text on a tint reports without failing by
  default.** The default light theme does not pass it (success text on
  `Badge`'s 15% tint was computed at 4.28:1 on 2026-12-28; not yet reproduced by
  a test), so failing would break the check for everyone at once.
- **Type steps carry a line height only when a brand sets one.** Default values
  would change every `text-*` class in every app.
- **A text field's box takes the press**, as well as the input being stretched:
  stretching alone leaves a small `Input` and `SearchInput` at 42px inside a
  44px box.

Not faults, so nothing is built: `VisuallyHidden` widening a page (it is pinned
to its corner; only raw `sr-only` in an unpositioned scroll box still does it),
the board's drag handles having no touch size
(`packages/boards/src/MoveHandle.tsx:156` reads `--control-h-md`), and the move
menu offering columns that take no drops (`packages/boards/src/move.ts:128`
filters them).

## Alternatives considered

Each item above names what was asked; the ask is the alternative.

## What would change this

- 1.0: peer ranges and the icon root are both revisited there.
- A second consumer asks for one of the declined items with a case the reasons
  above do not cover.
- The maintainer looks at the light status text and wants the check to fail by
  default.

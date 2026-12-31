---
type: decision
status: active
created: 2026-12-28
updated: 2026-12-28
summary: No public prop, prop value or callback is renamed or removed before 1.0. A new name may be added beside the old one, which keeps working. Answers the variant/tone/callback vocabulary question (2026-12-28).
paths:
  [
    packages/ui/src/components/Badge/*,
    packages/ui/src/components/Toast/*,
    packages/shipit/src/entity/*,
  ]
---

# Prop and callback names keep working until 1.0; a new name is only added beside the old one

## Context

A branded consumer is about to run conversion scripts that write `variant=` and
`tone=` at several hundred call sites, and asked whether those names will change
before 1.0. The open question
`variant-tone-callback-vocabulary-consolidation` (opened 2026-05-21) proposed
merging `variant` and `tone`, dropping `info`, `danger` and `muted`, and renaming
`onSelect` callbacks. Every release here is a `patch`
([v0-changeset-patch-policy](v0-changeset-patch-policy.md)), so a version number
would not signal such a break.

The question had also gone stale. Read at `main@5d94809` on 2026-12-28:

- `Alert`, `Banner` and `EmptyState` already take `tone`, with `err` for an error
  (`packages/ui/src/patterns/Alert/Alert.tsx:21`,
  `packages/ui/src/patterns/Banner/Banner.tsx:21`,
  `packages/ui/src/patterns/EmptyState/EmptyState.tsx:23`).
- `variant` carries a status only on `Badge`, `Toast` (and `toast()`) and, in
  `@ship-it-ui/shipit`, `EntityBadge`. Everywhere else `variant` is a visual style.
- `info` is its own colour role since 2026-12-10 and stays.
- `Tree`, `Calendar` and `Combobox` already expose `onValueChange`. A public
  `onSelect` remains on `CommandPalette`, the dropdown menu's items (Radix's own
  idiom), the map, the graph canvases and `useKeyboardList`.

## Decision

Until 1.0:

- No public prop, prop value or callback is renamed or removed.
- A new name may be added beside an old one. The old one keeps working, and the
  changeset says which is preferred.
- New components use `tone` for a status (`ok`, `warn`, `err`, `info`, `accent`)
  and `variant` for a visual style, and `onValueChange` for a single value.

Who decided: the maintainer was shown this as the recommended answer on
2026-12-28, with the alternatives below, and replied "Go ahead and move forward
with what you believe is best". The wording of the promise is the agent's.

## Alternatives considered

- **Rename now** (`tone` on `Badge`, `Toast` and `EntityBadge`; drop `variant`
  there): breaks every `<Badge variant="ok">` and `toast({ variant })` in every
  app, in a patch release.
- **Add `tone` beside `variant` on those three now:** allowed by this decision,
  not done. `Badge`'s `variant` mixes status values with `outline` and `solid`, so
  an alias needs a precedence rule, and no consumer has asked for it.
- **Leave the question open:** the consumer's scripts would wait, or run and be
  redone.

## What would change this

- The 1.0 cut ([1-0-stability-promise](../open-questions/1-0-stability-promise.md)):
  a consolidation, if wanted, is planned there with deprecation notices.
- A name that is wrong in a way that causes real faults, which the maintainer
  agrees to break early. The changeset body must then say so.

---
type: decision
status: active
created: 2027-01-01
updated: 2027-01-01
summary: 'Right-to-left: the library reads dir on <html> (useDirection; DirectionProvider for server rendering and regions) and passes it to each Radix root itself. Never rely on Radix DirectionProvider, never write rtl: or ltr:,…'
paths:
  [
    packages/ui/src/components/DirectionProvider/*,
    packages/ui/src/utils/direction.ts,
    packages/ui/src/utils/cn.ts,
    packages/source-guards/src/physical-direction.ts,
    packages/source-guards/src/radix-direction.ts,
  ]
---

# Reading direction is one setting: dir on html, handed to every Radix root as a prop

Proposed in the plan
[right-to-left-with-one-setting](../plans/right-to-left-with-one-setting.md).
The maintainer chose the three points marked "the maintainer" at its checkpoint
on 2026-12-31; the rest was the planner's design, challenged by an independent
agent and reviewed before it was built on 2027-01-01.

## Context

An app that set `dir="rtl"` on `<html>` got a half-mirrored library. Radix
resolves a direction as its own `dir` prop, else its own context, else `ltr`,
and writes the result on its roots, so Tabs, sliders, menus and the rest stayed
left-to-right islands. The maintainer asked for "one setting for the whole
library".

## Decision

- **The setting is `dir` on `<html>`** (the maintainer). `useDirection(local?)`
  returns the caller's `dir`, else the nearest `DirectionProvider`'s, else
  `rtl` when the attribute is exactly that, else `ltr`. A client-rendered app
  sets nothing else. A server cannot read the attribute, so a server-rendered
  app renders `DirectionProvider` as well; a region that reads the other way
  takes an element with `dir` and a provider inside it.
- **The library hands the direction to every Radix root as a prop.** Radix pins
  its internals to exact versions, and two copies of its direction package were
  installed here (`RadioGroup` held an older one): one Radix `DirectionProvider`
  gave Tabs `rtl` and RadioGroup `ltr`. A guard fails on a direction-reading
  root without `dir`, and on a Radix import nobody has classified.
- **Code that runs in an event or a measurement reads what is drawn**
  (`directionOf(element)`), so keys and scroll maths agree with the layout even
  in a layer portalled out of a region.
- **Classes are logical** (`ms-`, `ps-`, `start-`, `border-s`, `text-start`),
  and a guard fails on a physical one outside a named allowance. `cn()` treats a
  physical class, its logical twin and the both-sides class as one slot, so an
  app's override still wins.
- **What CSS cannot mirror reads `--ship-dir`** (1, or −1 under `dir="rtl"`, the
  nearest attribute winning), always with a fallback: `var(--ship-dir,1)`.
  Tailwind's `rtl:` and `ltr:` variants are not used: their selector also
  matches inside a `dir="ltr"` element of a right-to-left page.
- **A prop value of `left` or `right` always means that side** (the maintainer).
  `start` and `end` follow the direction, and every default is one of them.

## Alternatives Considered

- **Re-export Radix's `DirectionProvider`**: rejected, for the duplicate copies
  above. Which primitive it misses would differ from one install to the next.
- **A provider with no `<html>` fallback**: rejected by the maintainer. An app
  that forgets it is half mirrored with no error.
- **Each component reads the computed direction of its own element in an
  effect**: rejected. The first paint is wrong in every app.
- **`rtl:` variants beside each physical class**: rejected, for the island
  problem and because it doubles the classes.
- **Table `left`/`right` follow the text, as Markdown tables do**: rejected by
  the maintainer. One word would mean two things in the library.

## Consequences

- In development the outermost provider renders one hidden `<span>` to compare
  the direction drawn around it with its `dir`, and skips that when its only
  child is `<html>`. A production build renders no element.
- A layer portalled from a right-to-left region of a left-to-right page lays
  out left-to-right, the same limit as theme and density.
- A server-rendered app with `dir` on `<html>` and no provider is left-to-right
  in its HTML until hydration.
- An app that used Radix's own `DirectionProvider` for these components must
  use `dir` on `<html>` or this library's provider.

## Revisit Triggers

- Radix ships its primitives with one shared direction package that cannot be
  duplicated.
- Tailwind's `rtl:` variant becomes `:dir(rtl)` alone.
- A consumer needs the layout of a portalled layer to follow the region it was
  opened from.

## Related

- [density-is-a-scope-attribute](density-is-a-scope-attribute.md): the same shape, an attribute and a variable the nearest scope sets
- [two-copies-of-radix-focus-internals-loop-forever](../scars/two-copies-of-radix-focus-internals-loop-forever.md): the other time duplicate Radix internals bit
- [prop-names-keep-working-until-1-0](prop-names-keep-working-until-1-0.md)

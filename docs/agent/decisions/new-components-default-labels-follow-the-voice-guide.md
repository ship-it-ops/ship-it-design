---
type: decision
status: active
created: 2026-12-12
updated: 2026-12-12
summary: New components take their default labels from the docs voice guide where it has a line ("Reading your world.", "We lost the thread.", "Retry"); the maintainer chose this over neutral placeholders on 2026-12-12
paths:
  [
    packages/ui/src/patterns/LoadingState/*,
    packages/ui/src/patterns/ErrorState/*,
    packages/ui/src/patterns/DataState/*,
  ]
---

# Default labels of new components follow the docs voice guide

## Context

Plan [[page-states-links-and-page-header]] added components that show text of
their own when the caller gives none: a loading label, an error title, a retry
button. A review of the plan found that two of the plain defaults it proposed,
"Loading" and "Something went wrong", are listed under "What we don't say" in
the docs site's voice guide
(`apps/docs-site/app/(docs)/foundations/voice-and-content/page.mdx`), which
gives "Reading your world." and "We lost the thread. Retry?" in their place.

## Decision

The maintainer was asked at approval, on 2026-12-12, which defaults
`@ship-it-ui/ui` should ship, with three options: neutral placeholders (the
planner's recommendation, since another brand will consume the package), the
voice guide's wording, or no default title. The maintainer chose "The voice guide's
wording".

So, as built:

- `LoadingState`'s `label`, `DataState`'s `loadingLabel` and `DataTable`'s
  `loadingLabel` default to "Reading your world.".
- `ErrorState`'s `title` defaults to "We lost the thread." and its
  `retryLabel` to "Retry". The guide's one line was split across the title and
  the button by the planner.
- Where the guide has no line, the default stays plain: "Nothing to show",
  "Reference", "opens in a new tab".
- Every default has a prop to replace it.
- Existing components keep their defaults: `Spinner` and `SkeletonGroup` still
  say "Loading", `FilterPanel` still says "Reset".

## What it rules out

Inventing a neutral default for a new component when the voice guide already
has a line for that moment. Check the guide's table first.

## Consequences

A consumer with a different voice has to pass its own labels wherever these
components appear, or wrap each component once. That cost was put to the
maintainer in the question and accepted.

Not decided: whether the older defaults ("Loading", "Reset", "Remove") should
move to the guide's voice too. The plan left them alone as a non-goal.

## Related

- [[page-states-links-and-page-header]]: the plan, with the question and the answer in its Status

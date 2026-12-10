---
type: decision
status: active
created: 2026-12-10
updated: 2026-12-10
summary: Every link a component renders uses `Anchor`, which renders the app link component from `LinkProvider` for internal hrefs. Never write a raw `<a>` in ui or shipit; do not add `asChild` to nav components
paths:
  [
    packages/ui/src/components/LinkProvider/*,
    packages/ui/src/patterns/Sidebar/*,
    packages/ui/src/patterns/NavBar/*,
    packages/ui/src/patterns/Breadcrumbs/*,
  ]
---

# Router links go through one `LinkProvider`, not a slot per component

## Context

Navigation components rendered plain `<a href>`, so an app with a client-side
router reloaded the page on every click. The hand-off asked for the `asChild`
slot `Button` has on `NavItem`, `NavBar` items, `Crumb` and `CardLink`. The
plan
[branded-consumer-theming-and-links](../plans/branded-consumer-theming-and-links.md)
proposed one provider instead, and the maintainer confirmed that at approval
on 2026-12-10 ("LinkProvider (Recommended)").

## Decision

- `@ship-it-ui/ui` exports `LinkProvider`, `useLinkComponent` and `Anchor`.
- An app wraps itself once in `LinkProvider` with an adapter component that
  maps `href` to its router's link, forwards the ref and spreads the props it
  does not consume.
- Every link rendered by a component in `packages/ui/src` and
  `packages/shipit/src` goes through `Anchor`. `Anchor` renders the adapter
  for internal hrefs, and a plain `<a>` when there is no provider or the link
  is external, hash-only, has `target="_blank"` or `download`.
- A source-scan test in each package fails on a raw JSX `<a`.

## Alternatives Considered

- **`asChild` on each link component, plus a render hook for `NavBar`**:
  rejected. `NavBar` items are data, not JSX, so a slot cannot reach them and a
  second mechanism would be needed; a consumer would wrap its router link at
  every call site.

## Consequences

- With no provider, behaviour is unchanged.
- Per-link router options (`replace`, `prefetch`) are not passed by navigation
  components. `Button asChild` remains the way to render one specific router
  link.
- In a framework with server components, the adapter and the provider wrapper
  live in their own client module.
- `isInternalHref` normalises the value the way a browser's URL parser does
  before classifying it, because hrefs can come from data.

## Revisit Triggers

- Consumers ask for per-link router options on navigation components.
- `@ship-it-ui/next` should ship a ready-made provider for its framework's
  link.

## Related

- [branded-consumer-theming-and-links](../plans/branded-consumer-theming-and-links.md)
- [ssr-rsc-support-strategy](ssr-rsc-support-strategy.md)
- [component-authoring-shape](../patterns/component-authoring-shape.md)

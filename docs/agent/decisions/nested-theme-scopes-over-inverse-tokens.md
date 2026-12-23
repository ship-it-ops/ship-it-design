---
type: decision
status: active
created: 2026-12-10
updated: 2026-12-10
summary: '`data-theme` works on any element; dark tokens emit under `:root, [data-theme=dark]`, consumer dark overrides under `:root:not([data-theme=light]), [data-theme=dark]`. Do not add inverse-surface tokens'
paths:
  [
    packages/tokens/src/emit-css.ts,
    packages/tokens/src/emit-sparse.ts,
    packages/ui/src/styles/globals.base.css,
  ]
---

# A dark region in a light page is a theme scope, not inverse tokens

## Context

A branded consumer needs a dark navigation rail inside a light page. Dark was
"no attribute": every token sat in one `:root` block and only
`[data-theme='light']` existed as a selector, so a subtree could not opt back
into dark. Separately, a consumer's dark colour overrides were written under
`:root` in a file imported after the defaults; `:root` and
`[data-theme='light']` have equal specificity, so a dark-only override beat
the default light value on a light root. Both are settled in the plan
[branded-consumer-theming-and-links](../plans/branded-consumer-theming-and-links.md),
approved by the maintainer on 2026-12-10.

## Decision

- `data-theme="dark"` or `data-theme="light"` on any element themes its
  subtree.
- The default token file emits three blocks: `:root` for theme-invariant
  tokens; `:root, [data-theme='dark']` for dark colours, dark shadows and the
  dark elevation highlight; `[data-theme='light']` for the light overrides.
- The generated consumer override file emits `:root` for invariant overrides;
  `:root:not([data-theme='light']), [data-theme='dark']` for dark colours and
  shadows; `[data-theme='light']` for light ones. The `:not()` is what stops a
  dark-only override from applying to a light root.
- A base rule restates `color` and `color-scheme` on `[data-theme]` elements.
  A scope does not set a background.
- No `inverse` / `onInverse` tokens.

## Alternatives Considered

- **`inverse`, `onInverse` tokens**: rejected. They cover only background and
  text; every component placed on the surface (nav items, badges, focus rings)
  would need its own inverse variant.
- **Keep dark overrides under `:root`**: rejected. That is the leak.

## Consequences

- Theme-invariant tokens must stay out of the theme blocks, or a scope would
  reset a consumer's radius or type override to the default.
- Content rendered in a portal (menus, popovers, tooltips) mounts under `body`
  and takes the root theme; pass `data-theme` to that content.
- The cytoscape and graph-editor canvases read the document element and take
  the root theme.
- The generated override file's dark block has specificity (0,2,0) and
  outranks a hand-written `:root` rule.
- Consumers commit the generated file, so they must regenerate it after
  upgrading for scopes and the leak fix to take effect.

## Revisit Triggers

- A consumer needs portalled content to follow its scope automatically.
- The graph packages need to render inside a scope.

## Related

- [branded-consumer-theming-and-links](../plans/branded-consumer-theming-and-links.md)
- [dark-first-oklch-theming](dark-first-oklch-theming.md): dark stays the default; this adds scoping
- [ssr-rsc-support-strategy](ssr-rsc-support-strategy.md): the root attribute and its bootstrap are unchanged

---
type: scar
status: active
created: 2026-12-09
updated: 2026-12-09
summary: Adding a token-backed utility? Compile it and look for the rule. `--z-*` in `@theme` made `z-modal` a no-op for seven months; use `@utility` when Tailwind has no theme namespace for the property
paths: [packages/ui/src/styles/*]
---

# A Tailwind v4 `@theme` key outside a real namespace generates no class, silently

## What Happened

The May 2026 audit cycle "fixed" z-index by adding `--z-modal: var(--z-modal);`
(and eight siblings) to `@theme inline` in `globals.base.css`, expecting
Tailwind to mint `z-modal`, `z-popover`, `z-toast` and so on. Tailwind v4 has
no z-index theme namespace, so those keys generated nothing. All 25 uses of the
layer classes across `@ship-it-ui/ui` compiled to no CSS; every overlay had
`z-index: auto` and stacked by document order. It mostly looked right, because
Radix portals mount late, which is why nobody noticed until 2026-12-09.

It was found by compiling the stylesheet for an unrelated question and seeing
`z-modal` absent from the output, then confirmed against the built docs site
(`apps/docs-site/out/_next/static/chunks/*.css` had no `.z-modal` rule).

Fix: `@utility z-<layer> { z-index: var(--z-<layer>); }` for each layer.
Verified in a browser: dialog scrim and panel compute to 1300, toast viewport
to 1500.

## Tripwire

Bridging a token into a utility class? Tailwind only turns a `@theme` key into
a class when the key sits in a namespace it knows (`--color-*`, `--radius-*`,
`--spacing-*`, `--text-*`, `--font-*`, `--shadow-*` …). For anything else
(z-index, opacity presets, custom properties) write an `@utility` rule. Then
compile and look for the rule: `packages/ui/src/styles/globals.test.ts` does
this for every `z-` class a component uses.

## Why It Hurt

A class Tailwind does not recognise is not an error. Nothing throws, jsdom
tests cannot see CSS, and axe does not check stacking. The pattern note
[[theme-tokens-resolution-chain]] documented the broken chain as working.

## Don't Do This

- Don't assume a `@theme` key produced a utility because the neighbouring
  colour keys do.
- Don't give a modal's scrim a lower layer than its panel. With real z-index
  values that puts a second modal's scrim underneath the first modal's panel.
  Scrim and panel share `z-modal`; document order sorts stacked modals.
- Don't use a numeric `z-50` for a portaled, full-screen layer. It will sit
  under anything on the named scale (`Lightbox` had this).

## Related

- [[theme-tokens-resolution-chain]]: the chain, corrected for z-index
- [[reduced-motion-token-bypass]]: another token that looked wired and was not

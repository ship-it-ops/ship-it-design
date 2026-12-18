---
type: scar
status: active
created: 2026-12-10
updated: 2026-12-17
summary: Adding a `--text-*`, `--radius-*` or `--spacing-*` theme key? Add its name to the `extendTailwindMerge` config in `packages/ui/src/utils/cn.ts`, or `cn()` drops a colour beside it or keeps two conflicting classes. `cn.t…
paths: [packages/ui/src/utils/cn.ts, packages/ui/src/styles/globals.base.css]
---

# A token-named utility that `cn()` does not know is merged wrongly, silently

## What Happened

`cn()` was plain `twMerge(clsx())` with tailwind-merge 2.6.1, which knows
Tailwind's own class names only. This design system mints its own through
`@theme inline`: `text-m-body`, `rounded-base`, `rounded-m-tab`, `h-touch`,
`p-gutter` and so on. tailwind-merge took `text-m-body` for a text colour and
dropped the real colour beside it, and did not see `rounded-base` or `h-touch`
as conflicting with `rounded-md` or `h-[32px]`, so both stayed and the compiled
CSS order decided.

Found on 2026-12-10 while planning: `twMerge('bg-accent text-on-accent h-touch
text-m-body rounded-base')` returned the string without `text-on-accent`. A
touch-density medium primary Button had lost its text colour and had 8px
corners instead of 10px; touch-density inputs had 8px instead of 12px. Nobody
had noticed.

Fix (commit `a549343`): `cn.ts` uses `extendTailwindMerge` with the token
names under `theme.spacing`, `theme.borderRadius` and a `font-size` class
group. `cn.test.ts` reads `globals.base.css` and fails when a `--text-*`,
custom `--radius-*` or custom `--spacing-*` key is not known to `cn()`.

## Tripwire

Adding or renaming a theme key that mints a utility? Add the name to
`packages/ui/src/utils/cn.ts`. The drift test in `cn.test.ts` will fail if you
forget, for those three namespaces.

The same holds for a class written as an `@utility` rule. Updated 2026-12-17:
the nine named z-index layers (`z-modal`, `z-toast` and the rest) became
`@utility` rules in `7e7d2c3` and were not added to `cn.ts`, so
`cn('z-modal', 'z-[2000]')` kept both, and the layer, which Tailwind writes
after its own `z-*` classes, won: a caller's z-index on any overlay was
ignored. A review found it before release. They are now a `z` class group, and
the drift test covers every `@utility z-*` rule. A new `@utility` for a
property Tailwind already has utilities for needs a class group too; the drift
test does not know about it until you add it there.

One side effect to expect: tailwind-merge treats a font-size class as
replacing an earlier `leading-*` class. Once a named size is known to it, a
`leading-*` written before that size in the same `cn()` call is dropped. Put
the line-height class after the size (this bit `AskBar`, fixed in `b69155e`).

## Why It Hurt

A wrongly merged class is not an error. jsdom tests cannot see which CSS rule
wins, and the result often looks plausible. Any plan that replaces literal
sizes with named tokens (`text-[13px]` to `text-body`) walks straight into it.

## Don't Do This

- Don't assume `cn()` resolves conflicts between a token-named class and a
  Tailwind one. Check with `cn('a', 'b')` in a test.
- Don't upgrade tailwind-merge to its Tailwind 4 major without re-running
  `cn.test.ts`: the configuration keys differ.

## Related

- [[tailwind-theme-key-without-namespace-is-silent]]: the other way a token-backed class fails silently
- [[theme-tokens-resolution-chain]]: where the theme keys come from
- [[branded-consumer-theming-and-links]]: the plan that found and fixed it

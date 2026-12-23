---
'@ship-it-ui/tokens': patch
---

`ship-it.config.ts` can now set more of the brand:

- `radius` overrides any radius token (`xs`, `sm`, `md`, `base`, `lg`, `xl`,
  `full`), written as `--radius-<key>` on `:root`. Values must be `0`, a length
  in `px`, `rem`, `em` or `%`, `calc(...)` or `var(--name)`.
- `shadow.dark` and `shadow.light` override `sm`, `base` and `lg` per theme,
  written as `--shadow-sm`, `--shadow` and `--shadow-lg`. A shadow of `none` is
  written as `0 0 #0000`: `none` inside the composed `box-shadow` list would
  invalidate the whole declaration and remove focus rings with it.
- `typography.fontFamily.heading` sets the heading font family.

A colour role can now be set to another role with `var(--name)`, for example
`focusRing: 'var(--color-accent-text)'`.

When you override `accent` with a colour that does not use `--accent-h`, the
accent tints now follow it: `accentDim`, `accentGlow` and `accentSoft` are
derived from your accent unless you set them, and `accentSoftText` follows
`accentText`. `shipit build-tokens` prints a warning (`!`) when `accent` is
overridden without `accentText`, and for an unknown top-level config key.

Every value the build writes is now checked: a value containing `;`, `{`, `}`
or `/*` fails the build with an error naming the key. A config key must now be
a plain identifier (a letter, then letters, digits or `-`), and a value with
unbalanced brackets or quotes is now an error.

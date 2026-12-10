---
'@ship-it-ui/ui': patch
---

Build against stable Tailwind. The `tailwindcss` dev dependency moves from the
`4.0.0-beta.3` pin to `^4.3.3`, so the stylesheet behind `@import 'tailwindcss'`
now comes from the same release as the compiler (4.3.3) instead of a stale beta.

Utility classes compile to the same CSS as before. The base layer (preflight)
changes slightly, as Tailwind's own 4.3 preflight does:

- The default `html` font is read straight from `--font-family-sans` (and `code`
  etc. from `--font-family-mono`) instead of through `--font-sans`/`--font-mono`
  aliases; the resolved font is unchanged, and the non-Geist fallback stack is
  the 4.3 system stack.
- `body { line-height: inherit }` is gone from preflight.
- The Firefox `:-moz-focusring` reset no longer applies to iframes.
- The placeholder colour (`currentcolor` at 50%) applies only in browsers that
  support it correctly, inside an `@supports` guard.
- `::-webkit-calendar-picker-indicator` gets `line-height: 1`.

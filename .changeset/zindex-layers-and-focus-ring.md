---
'@ship-it-ui/tokens': patch
'@ship-it-ui/ui': patch
'@ship-it-ui/shipit': patch
---

Fix two styling bugs that affected every overlay and every focusable control.

**Named z-index layers now generate CSS.** `z-modal`, `z-popover`, `z-toast`,
`z-tooltip`, `z-overlay`, `z-dropdown`, `z-sticky`, `z-raised` and `z-base` were
declared as `@theme` keys, which Tailwind v4 ignores for z-index, so the 25
places that use them compiled to nothing and overlays stacked by document order.
They are now real utilities reading the `--z-*` tokens. Toasts and tooltips sit
above modals, and popovers above the dialog that opens them, regardless of where
they mount. A modal's scrim now shares the `modal` layer with its panel (the `ListingDetail`
overlay moved from `overlay` to `modal` for this), and
`Lightbox` moved from `z-50` onto that layer, so a second modal still covers the
first.

**Focus rings meet 3:1 contrast.** The ring used `accent-dim` (the accent at
about 12% opacity), which measured 1.1–1.3:1 against the page. A new
`focusRing` colour token (`--color-focus-ring`, `ring-focus-ring`) defaults to
the accent and measures at least 5.9:1 on `bg`, `panel` and `panel-2` in both
themes at any accent hue. 47 controls and the base `:focus-visible` outline use
it. Text-entry controls whose border turns accent on focus keep the soft halo.
`focusRing` can be overridden in `ship-it.config.ts`.

Focused controls look more prominent than before. If you relied on the faint
ring, override `focusRing`.

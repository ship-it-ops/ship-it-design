/**
 * Color tokens.
 *
 * Two layers + a master hue knob:
 *
 *   1. `accentH` — the OKLCH hue that drives every accent shade (default 200, cyan-blue).
 *      Override at runtime via the CSS variable `--accent-h: 280` to reskin the whole UI
 *      to purple in one declaration. No component code changes.
 *
 *   2. `colorPrimitive` — raw OKLCH ramps for the companion palette: ok / warn / err /
 *      purple / pink. Never used directly in components.
 *
 *   3. `colorSemanticDark` (default) and `colorSemanticLight` — role-based aliases that
 *      components actually consume: `bg`, `panel`, `panel2`, `border`, `borderStrong`,
 *      `text`, `textMuted`, `textDim`, `accent`, `accentText`, `accentDim`, `accentGlow`,
 *      `primary`, `onPrimary`, `ok`, `warn`, `err`, `info`, `infoFg`, `infoText`,
 *      `purple`, `pink`.
 *
 * The accent CSS variable references `var(--accent-h)` directly, so swapping the hue
 * propagates harmonically across `accent`, `accentText`, `accentDim`, and `accentGlow`.
 */

/** Master hue for the OKLCH accent. Override via `--accent-h` CSS variable at runtime. */
export const accentH = 200;

/**
 * Companion palette — OKLCH ramps for non-accent semantic states. These are NOT consumed
 * directly by components; the semantic maps below alias them.
 */
export const colorPrimitive = {
  ok: 'oklch(0.82 0.17 150)',
  warn: 'oklch(0.82 0.16 75)',
  err: 'oklch(0.72 0.19 25)',
  purple: 'oklch(0.78 0.14 300)',
  pink: 'oklch(0.78 0.15 0)',
} as const;

/** Dark theme — the default. Lives in `:root`. */
export const colorSemanticDark = {
  bg: '#0a0a0b',
  panel: '#111113',
  /** Second-tier panel (slightly lighter). Hyphenated key matches the handoff CSS var name. */
  'panel-2': '#16161a',
  border: '#1f1f24',
  borderStrong: '#2a2a31',

  text: '#ededef',
  textMuted: '#8a8a94',
  // 4.62:1 on `panel-2`, the lowest-contrast surface it sits on.
  textDim: '#80808a',

  // Accents reference the runtime `--accent-h` knob.
  accent: 'oklch(0.82 0.12 var(--accent-h))',
  accentText: 'oklch(0.9 0.1 var(--accent-h))',
  accentDim: 'oklch(0.82 0.12 var(--accent-h) / 0.12)',
  accentGlow: 'oklch(0.82 0.12 var(--accent-h) / 0.4)',
  // Soft tinted plate surface + the readable accent foreground to use ON it.
  // `accentSoftText` intentionally aliases `accentText` so on-plate copy matches accent text.
  accentSoft: 'oklch(0.82 0.12 var(--accent-h) / 0.16)',
  accentSoftText: 'oklch(0.9 0.1 var(--accent-h))',

  // Foreground for components on an accent surface (primary buttons, solid
  // badges). Dark theme accent is bright → near-black reads best.
  onAccent: '#0a0a0b',

  // Focus indicator colour (`ring-focus-ring`, and the base `:focus-visible`
  // outline). It is often a control's only focus indicator, so it must reach
  // 3:1 against `bg`, `panel` and `panel-2` (WCAG 1.4.11): never an alpha tint
  // such as `accentDim`. Aliases the accent so a re-skinned accent carries the
  // ring with it; override it on its own when the accent is not a safe ring
  // colour. `focus-ring.test.ts` measures it at every accent hue.
  focusRing: 'var(--color-accent)',

  // Fill of filled actions (primary buttons) and of a control's "on" state
  // (checked switch, checkbox, radio). Must reach 3:1 against `bg`, `panel`
  // and `panel-2`. Aliases the accent by default; a branded consumer can
  // override it on its own when the brand colour differs from the accent.
  primary: 'var(--color-accent)',
  // Text and icons on a `primary` fill.
  onPrimary: 'var(--color-on-accent)',

  // Informational status colour, alongside `ok`, `warn` and `err`. Aliases the
  // accent by default. `infoFg` is text on a solid `info` fill; `infoText` is
  // info-coloured text on a surface.
  info: 'var(--color-accent)',
  infoFg: 'var(--color-on-accent)',
  infoText: 'var(--color-accent-text)',

  ok: colorPrimitive.ok,
  warn: colorPrimitive.warn,
  err: colorPrimitive.err,
  purple: colorPrimitive.purple,
  pink: colorPrimitive.pink,

  // Foregrounds for components that sit ON a solid `bg-ok`/`bg-warn`/`bg-err` surface.
  // Companion palette is bright in dark theme, so near-black text gets ≥4.5:1 contrast.
  okFg: '#0a0a0b',
  warnFg: '#0a0a0b',
  errFg: '#0a0a0b',

  // Foregrounds for `text-ok`/`text-warn`/`text-err` use cases (text on bg/panel).
  // In dark theme the companion palette is already bright enough to read on `#0a0a0b`,
  // so okText/warnText/errText alias the bright ramps.
  okText: colorPrimitive.ok,
  warnText: colorPrimitive.warn,
  errText: colorPrimitive.err,

  // Marketing surfaces (CTAStrip, hero gradients). Theme-aware so light theme stays light.
  ctaFrom: 'oklch(0.2 0.08 260)',
  ctaTo: 'oklch(0.16 0.06 300)',

  // Consumer-marketplace semantics (rating/trust/sale). Aliased where the hue matches an
  // existing companion so divergence is cheap when product needs differ.
  rating: 'oklch(0.85 0.17 80)',
  ratingDim: '#2a2a31',
  verified: colorPrimitive.ok,
  sale: colorPrimitive.pink,
  saleText: colorPrimitive.pink,

  // Avatar fallback L+C. Hue is derived from name hash at render time.
  avatarFallbackL: '0.4',
  avatarFallbackC: '0.1',
} as const;

/** Light theme — applied via `[data-theme="light"]`. Overrides only what changes. */
export const colorSemanticLight = {
  bg: '#fbfbfa',
  panel: '#ffffff',
  'panel-2': '#f5f5f3',
  border: '#e8e8e4',
  borderStrong: '#d6d6d0',

  text: '#0e0e10',
  textMuted: '#5a5a63',
  textDim: '#6f6f78',

  accent: 'oklch(0.45 0.13 var(--accent-h))',
  accentText: 'oklch(0.38 0.13 var(--accent-h))',
  accentDim: 'oklch(0.72 0.13 var(--accent-h) / 0.10)',
  accentGlow: 'oklch(0.72 0.13 var(--accent-h) / 0.25)',
  // Soft tinted plate surface + the readable accent foreground to use ON it.
  // `accentSoftText` intentionally aliases `accentText` so on-plate copy matches accent text.
  accentSoft: 'oklch(0.72 0.13 var(--accent-h) / 0.14)',
  accentSoftText: 'oklch(0.38 0.13 var(--accent-h))',

  // Light theme accent is dark → white reads best.
  onAccent: '#ffffff',

  // Same alias as dark: the light accent is dark enough to ring a light surface.
  focusRing: 'var(--color-accent)',

  // Same aliases as dark: see the comments there.
  primary: 'var(--color-accent)',
  onPrimary: 'var(--color-on-accent)',
  info: 'var(--color-accent)',
  infoFg: 'var(--color-on-accent)',
  infoText: 'var(--color-accent-text)',

  // Companion palette tuned for light bg `#fbfbfa`. The dark-theme ramps were too
  // light to read as text in light mode (`text-err` ≈3.0:1, `text-warn` ≈1.5:1).
  // These darker L values keep the same hues but pass ≥4.5:1 against `#fbfbfa`.
  ok: 'oklch(0.55 0.17 150)',
  warn: 'oklch(0.55 0.17 75)',
  err: 'oklch(0.5 0.19 25)',
  purple: 'oklch(0.5 0.14 300)',
  pink: 'oklch(0.5 0.15 0)',

  // On-solid foregrounds, each the colour that reaches 4.5:1 on its light-theme fill:
  // pure black on `bg-ok` (4.75:1; near-black reached only 4.47:1), white on
  // `bg-warn` (4.96:1; near-black reached only 3.99:1) and on `bg-err`.
  okFg: '#000000',
  warnFg: '#ffffff',
  errFg: '#ffffff',

  // Text-on-bg foregrounds for light theme. Drop L further so the text reads as text
  // (≥4.5:1 against `#fbfbfa`), not as a status pill. These are the lightest that also
  // reach 4.5:1 on a tint of their fill: 25% for `ok` and `warn`, 18% for `err`.
  okText: 'oklch(0.44 0.17 150)',
  warnText: 'oklch(0.47 0.17 75)',
  errText: 'oklch(0.49 0.19 25)',

  // Marketing surfaces (CTAStrip). Light-theme equivalents look right on a brighter bg.
  ctaFrom: 'oklch(0.96 0.02 260)',
  ctaTo: 'oklch(0.94 0.03 300)',

  // Consumer-marketplace semantics. `rating` drops L for ≥4.5:1 against light bg; the
  // companion-aliased tokens reuse the light-tuned companion ramps so contrast is consistent.
  rating: 'oklch(0.6 0.17 80)',
  ratingDim: '#d6d6d0',
  verified: 'oklch(0.55 0.17 150)',
  sale: 'oklch(0.5 0.15 0)',
  saleText: 'oklch(0.42 0.18 0)',

  // Avatar fallback L+C — same hue rotation, slightly darker L for contrast against light bg.
  avatarFallbackL: '0.55',
  avatarFallbackC: '0.12',
  // `satisfies` (instead of a plain annotation) keeps each value's literal type
  // intact while forcing this map to expose every key in `colorSemanticDark`.
  // A missing or extra key here is a compile error — the two themes can't drift.
} as const satisfies Record<keyof typeof colorSemanticDark, string>;

export type ColorSemantic = typeof colorSemanticDark;
export type ColorSemanticToken = keyof ColorSemantic;

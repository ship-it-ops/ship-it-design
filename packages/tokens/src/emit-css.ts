/**
 * CSS custom-property emitter for the Ship-It design token set.
 *
 * This module is the extracted core of `scripts/build-css.ts` and is
 * intentionally free of file-system side-effects so it can be imported by
 * the build script, tests, and the consumer-facing CLI alike.
 *
 * Emission shape:
 *
 *   :root {
 *     --accent-h: 200;          // master hue knob
 *     // theme-invariant tokens (type, spacing, radius, motion, z-index, …)
 *   }
 *
 *   :root,
 *   [data-theme='dark'] {
 *     // dark theme (color + shadow + inset highlight) — the default, and
 *     // restated on any element that opts a subtree back into dark
 *   }
 *
 *   [data-theme='light'] {
 *     // light theme overrides ONLY (color + shadow)
 *   }
 *
 *   :root,
 *   [data-density='comfortable'],
 *   [data-density='auto'] {
 *     --control-h-md: var(--density-comfortable-control-h-md, 32px);
 *     // one line per density token: the comfortable value, the default
 *   }
 *
 *   :root[data-density='touch'],
 *   [data-density='touch'] {
 *     --control-h-md: var(--density-touch-control-h-md, var(--touch-min));
 *     // one line per density token: the touch value
 *   }
 *
 *   @media (pointer: coarse) {
 *     :root[data-density='auto'],
 *     [data-density='auto'] {
 *       // the touch lines again: `auto` is touch when the main pointer is coarse
 *     }
 *   }
 *
 *   // The `--density-comfortable-…` and `--density-touch-…` source variables
 *   // are never declared here: a consumer sets one to override a token, and an
 *   // unset one falls through to the default. The order of the three density
 *   // rules matters: a later rule of equal weight wins, and the
 *   // `:root[data-density=…]` forms out-rank a bare `:root` rule that a
 *   // consumer writes after this file.
 *
 *   @media (prefers-reduced-motion: reduce) {
 *     :root { --duration-micro: 0ms; --duration-step: 0ms; }
 *   }
 */

import {
  accentH,
  breakpoint,
  colorSemanticDark,
  colorSemanticLight,
  density,
  type DensityMode,
  duration,
  easing,
  elevation,
  fontFamily,
  fontSize,
  fontSizeMobile,
  fontWeight,
  lineHeight,
  mobileLayout,
  radius,
  radiusMobile,
  shadowDark,
  shadowLight,
  spacing,
  touch,
  tracking,
  zIndex,
} from './index.js';

// camelCase → kebab-case. Keep digits attached to the preceding letter so `h4`
// stays `h4`, not `h-4`. Insert a hyphen before every uppercase letter so
// adjacent humps (`rowHLg` → `row-h-lg`) split correctly.
export const kebab = (s: string): string =>
  s
    .replace(/([A-Z])/g, '-$1')
    .replace(/^-/, '')
    .toLowerCase();

type TokenValue = string | number;

export const block = (prefix: string, obj: Record<string, TokenValue>): string =>
  Object.entries(obj)
    .map(([k, v]) => `  --${prefix}-${kebab(String(k))}: ${v};`)
    .join('\n');

/**
 * Same as `block()` but without a prefix segment — emits `--{kebab(key)}` directly.
 * Used for mobile layout tokens (`--row-h`, `--tabbar-h`, …) that the design
 * canvas defines with no namespace prefix.
 */
export const blockNoPrefix = (obj: Record<string, TokenValue>): string =>
  Object.entries(obj)
    .map(([k, v]) => `  --${kebab(String(k))}: ${v};`)
    .join('\n');

/**
 * Shadow is special: handoff uses `--shadow` (no suffix) for the base level, plus
 * `--shadow-sm` and `--shadow-lg`. So we emit them explicitly rather than via block().
 */
export const shadowBlock = (s: { sm: string; base: string; lg: string }): string =>
  [`  --shadow-sm: ${s.sm};`, `  --shadow: ${s.base};`, `  --shadow-lg: ${s.lg};`].join('\n');

/**
 * One line per density token for one mode: the resolved variable reads the
 * mode's source variable and falls back to the token's value in that mode.
 */
const densityBlock = (mode: DensityMode, indent: string): string =>
  Object.entries(density)
    .map(([k, v]) => `${indent}--${kebab(k)}: var(--density-${mode}-${kebab(k)}, ${v[mode]});`)
    .join('\n');

export const buildTokenCss = (): string => {
  const root = [
    '  /* Master accent hue — override at runtime to reskin */',
    `  --accent-h: ${accentH};`,
    '',
    '  /* Typography — families */',
    block('font-family', fontFamily),
    '',
    '  /* Typography — sizes */',
    block('font-size', fontSize),
    '',
    '  /* Typography — weights */',
    block('font-weight', fontWeight),
    '',
    '  /* Typography — line-heights */',
    block('line-height', lineHeight),
    '',
    '  /* Typography — tracking */',
    block('tracking', tracking),
    '',
    '  /* Spacing (4pt base, irregular ramp — handoff skips 7) */',
    block('space', spacing),
    '',
    '  /* Radius */',
    block('radius', radius),
    '',
    '  /* Motion — durations */',
    block('duration', duration),
    '',
    '  /* Motion — easings */',
    block('easing', easing),
    '',
    '  /* Breakpoints (informational; Tailwind reads its own config) */',
    block('breakpoint', breakpoint),
    '',
    '  /* Z-index */',
    block('z', zIndex),
    '',
    '  /* Mobile — touch targets (Apple HIG min 44pt) */',
    block('touch', touch),
    '',
    '  /* Mobile — layout dimensions */',
    blockNoPrefix(mobileLayout),
    '',
    '  /* Mobile — bumped type scale (body 13→15, h1 34→30) */',
    block('font-size-m', fontSizeMobile),
    '',
    '  /* Mobile — radii */',
    block('radius-m', radiusMobile),
  ].join('\n');

  const dark = [
    '  /* Color (semantic, dark theme — default) */',
    block('color', colorSemanticDark),
    '',
    '  /* Shadow (dark recipe) */',
    shadowBlock(shadowDark),
    '',
    '  /* Elevation accents (inset highlights for elevated dark surfaces) */',
    `  --elevation-inset-highlight: ${elevation.insetHighlightDark};`,
  ].join('\n');

  const lightOverrides = [
    '  /* Color (semantic, light theme — overrides only) */',
    block('color', colorSemanticLight),
    '',
    '  /* Shadow (light recipe) */',
    shadowBlock(shadowLight),
    '',
    '  /* Elevation: inset highlight is invisible on light surfaces, zero it out */',
    `  --elevation-inset-highlight: ${elevation.insetHighlightLight};`,
  ].join('\n');

  return `/* AUTO-GENERATED by scripts/build-css.ts — do not edit by hand. */

:root {
${root}
}

:root,
[data-theme='dark'] {
${dark}
}

[data-theme='light'] {
${lightOverrides}
}

:root,
[data-density='comfortable'],
[data-density='auto'] {
  /* Density (comfortable — the default). Override a token through its --density-comfortable- variable. */
${densityBlock('comfortable', '  ')}
}

:root[data-density='touch'],
[data-density='touch'] {
  /* Density (touch). Override a token through its --density-touch- variable. */
${densityBlock('touch', '  ')}
}

@media (pointer: coarse) {
  :root[data-density='auto'],
  [data-density='auto'] {
    /* Density (auto is touch when the main pointer is coarse) */
${densityBlock('touch', '    ')}
  }
}

@media (prefers-reduced-motion: reduce) {
  :root {
    --duration-micro: 0ms;
    --duration-step: 0ms;
  }
}
`;
};

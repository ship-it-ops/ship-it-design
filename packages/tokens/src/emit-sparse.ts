import type { ColorSemanticToken } from './color.js';
import type { ShipItConfig } from './config.js';
import { density } from './density.js';
import { kebab } from './emit-css.js';
import type { ShadowToken } from './shadow.js';
import { fontSize } from './typography.js';
import { isSafeCssValue, isValidCssColor, isValidCssLength, isValidCssShadow } from './validate.js';

type Section = { lines: string[] };
type Theme = 'dark' | 'light';
type ColorOverrides = Partial<Record<ColorSemanticToken, string>>;
type DerivedTint = 'accentDim' | 'accentGlow' | 'accentSoft';

const KNOWN_TOP_LEVEL_KEYS = new Set([
  'accentH',
  'color',
  'typography',
  'radius',
  'shadow',
  'density',
  'output',
]);

/** `--shadow` has no suffix for the base level; see `shadowBlock` in emit-css. */
const SHADOW_VARS: Record<ShadowToken, string> = {
  sm: '--shadow-sm',
  base: '--shadow',
  lg: '--shadow-lg',
};

/**
 * Alpha (percent) of each accent tint in the default tokens, per theme. Used to
 * derive the tints from an overridden accent.
 */
const DERIVED_TINT_ALPHA: Record<Theme, Record<DerivedTint, number>> = {
  dark: { accentDim: 12, accentGlow: 40, accentSoft: 16 },
  light: { accentDim: 10, accentGlow: 25, accentSoft: 14 },
};

/** Each status base role with the text role that colours its words. */
const STATUS_TEXT_ROLES: readonly (readonly [ColorSemanticToken, ColorSemanticToken])[] = [
  ['ok', 'okText'],
  ['warn', 'warnText'],
  ['err', 'errText'],
];

/** Written above the `@theme inline` block, for someone who opens the file. */
const THEME_BLOCK_COMMENT =
  '/* Tailwind reads this block only when this file is imported from the stylesheet that imports `globals.css`. */';

const formatLine = (cssName: string, value: string | number): string => `  ${cssName}: ${value};`;

/**
 * Characters `JSON.stringify` leaves as they are that a terminal or log viewer
 * may still treat as a line break or a control: the C1 controls (U+0080 to
 * U+009F, which include U+0085, next line) and the line and paragraph
 * separators.
 */
const UNESCAPED_BREAKS = /[\u0080-\u009f\u2028\u2029]/g;

/**
 * Config text echoed in a message, double-quoted and escaped, so a line break
 * or escape character in it cannot start a new line in the build log.
 */
const quote = (text: unknown): string =>
  JSON.stringify(String(text)).replace(
    UNESCAPED_BREAKS,
    (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`,
  );

/** A config key becomes part of a custom property name, so it must be a plain identifier. */
const PLAIN_KEY = /^[a-zA-Z][a-zA-Z0-9-]*$/;

const assertKey = (group: string, key: string): void => {
  if (!PLAIN_KEY.test(key)) {
    throw new Error(
      `Invalid config key in ${group}: ${quote(key)}. Keys must start with a letter and hold only letters, digits and "-".`,
    );
  }
};

const assertSafe = (path: string, value: string | number): void => {
  if (!isSafeCssValue(String(value))) {
    throw new Error(
      `Unsafe CSS value for ${path}: ${quote(value)}. Values may not contain ";", "{", "}", "/*" or a line break; brackets and quotes must balance; and a value may not end with a backslash.`,
    );
  }
};

const validateColor = (key: string, value: string): void => {
  assertSafe(`color.${key}`, value);
  if (!isValidCssColor(value)) {
    throw new Error(
      `Invalid CSS color for color.${key}: ${quote(value)}. Use a hex, rgb/rgba, hsl, oklch, lab/lch, color(), color-mix(), var(--name), or a CSS color keyword.`,
    );
  }
};

/**
 * A JavaScript config is not type-checked, so the value may not be a string. A
 * number is checked as its text (`0` passes); anything else that is not a
 * string is reported with its key and its type.
 * The safety check comes before the length check: the length pattern alone
 * accepts a value such as `calc(1px /* )`, which would open a comment in the
 * output file.
 */
const validateLength = (path: string, value: string | number | undefined): void => {
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error(
      `Invalid CSS length for ${path}: expected a string such as "36px", got ${typeof value}.`,
    );
  }
  const text = String(value);
  assertSafe(path, text);
  if (!isValidCssLength(text)) {
    throw new Error(
      `Invalid CSS length for ${path}: ${quote(text)}. Use 0, a length in px, rem, em or %, calc(), or var(--name).`,
    );
  }
};

const validateRadius = (key: string, value: string | number | undefined): void =>
  validateLength(`radius.${key}`, value);

const validateShadow = (path: string, value: string): void => {
  assertSafe(path, value);
  if (!isValidCssShadow(value)) {
    throw new Error(
      `Invalid CSS shadow for ${path}: ${quote(value)}. Use a box-shadow value, or "none" on its own.`,
    );
  }
};

/**
 * `none` inside Tailwind's composed `box-shadow` list (shadow, ring, inset
 * shadow…) makes the whole declaration invalid, which also drops focus rings.
 * A transparent zero shadow draws nothing and keeps the list valid.
 */
const normaliseShadow = (value: string): string =>
  value.trim().toLowerCase() === 'none' ? '0 0 #0000' : value;

/** The accent, when it is overridden with a colour that no longer follows `--accent-h`. */
const overriddenAccent = (overrides: ColorOverrides): string | undefined =>
  overrides.accent !== undefined && !overrides.accent.includes('var(--accent-h)')
    ? overrides.accent
    : undefined;

/**
 * Returns the overrides plus the accent roles derived from an overridden
 * accent. When `accent` is set to a colour that does not reference
 * `var(--accent-h)`, each of `accentDim`, `accentGlow` and `accentSoft` the
 * overrides do not set becomes a translucent mix of the accent at the default
 * tokens' alpha for that theme, and `accentSoftText` follows `accentText` when
 * only `accentText` is set. Keys the overrides set are never replaced.
 */
export const withDerivedAccent = (theme: Theme, overrides: ColorOverrides): ColorOverrides => {
  const accent = overriddenAccent(overrides);
  if (accent === undefined) return { ...overrides };
  const derived: ColorOverrides = {};
  for (const [key, alpha] of Object.entries(DERIVED_TINT_ALPHA[theme]) as [DerivedTint, number][]) {
    if (overrides[key] === undefined) {
      derived[key] = `color-mix(in oklab, ${accent} ${alpha}%, transparent)`;
    }
  }
  if (overrides.accentText !== undefined && overrides.accentSoftText === undefined) {
    derived.accentSoftText = overrides.accentText;
  }
  return { ...overrides, ...derived };
};

export type EmitOptions = {
  /** Path to the source config file. Embedded as a comment in the output for traceability. */
  sourceConfig?: string;
};

export type SparseOverride = {
  /** The override stylesheet, or `''` when the config overrides nothing. */
  css: string;
  /** Problems that do not stop the build but likely need the author's attention. */
  warnings: string[];
};

const emitColors = (
  theme: Theme,
  overrides: ColorOverrides | undefined,
  section: Section,
  warnings: string[],
): void => {
  if (!overrides) return;
  // Validate what the author wrote; derived values are built from validated ones.
  for (const [key, value] of Object.entries(overrides)) {
    assertKey(`color.${theme}`, key);
    validateColor(key, value);
  }
  if (overriddenAccent(overrides) !== undefined && overrides.accentText === undefined) {
    warnings.push(
      `color.${theme}.accent is overridden but accentText is not: accent-coloured text keeps the default hue. Set accentText to a text-safe shade of your accent.`,
    );
  }
  // The text roles have their own defaults and do not follow the base roles.
  // `info` needs no warning: `infoText` already follows the accent's text role.
  for (const [role, textRole] of STATUS_TEXT_ROLES) {
    if (overrides[role] !== undefined && overrides[textRole] === undefined) {
      warnings.push(
        `color.${theme}.${role} is overridden but ${textRole} is not: ${role}-coloured words keep the default colour. Set ${textRole} to a text-safe shade.`,
      );
    }
  }
  for (const [key, value] of Object.entries(withDerivedAccent(theme, overrides))) {
    section.lines.push(formatLine(`--color-${kebab(key)}`, value));
  }
};

const emitShadows = (
  theme: Theme,
  overrides: Partial<Record<ShadowToken, string>> | undefined,
  section: Section,
): void => {
  if (!overrides) return;
  for (const [key, value] of Object.entries(overrides)) {
    if (!Object.hasOwn(SHADOW_VARS, key)) {
      throw new Error(`Invalid config key in shadow.${theme}: ${quote(key)}. Use sm, base or lg.`);
    }
    validateShadow(`shadow.${theme}.${key}`, value);
    section.lines.push(formatLine(SHADOW_VARS[key as ShadowToken], normaliseShadow(value)));
  }
};

/**
 * Builds only the tokens a consumer's config overrides, in up to four blocks:
 *
 *   :root { }                          theme-invariant (accent hue, typography, radius,
 *                                      density source variables)
 *   :root:not([data-theme='light']),
 *   [data-theme='dark'] { }            dark colours and shadows
 *   [data-theme='light'] { }           light colours and shadows
 *   @theme inline { }                  the line height of each type step that sets one,
 *                                      for its `text-*` class
 *
 * Dark values are not written under bare `:root`: this file is imported after
 * the defaults, so a `:root` rule would tie `[data-theme='light']` on
 * specificity and win on source order, leaking a dark value into the light
 * theme. `:root:not([data-theme='light'])` applies only to a root that is not
 * light, and `[data-theme='dark']` lets any element opt its subtree into dark.
 *
 * `@theme` is valid only at the top level, so that block is never nested in a
 * selector. Tailwind reads it only when this file is part of the stylesheet
 * that imports `globals.css`.
 *
 * Throws, naming the key, on any key that is not a plain identifier (or, for
 * shadows, not `sm`, `base` or `lg`), and on any value that is invalid or could
 * break out of its declaration. An unknown density mode or density token is
 * ignored with a warning.
 */
export const buildSparseOverride = (
  config: ShipItConfig,
  options: EmitOptions = {},
): SparseOverride => {
  const warnings: string[] = [];
  const rootSection: Section = { lines: [] };
  const darkSection: Section = { lines: [] };
  const lightSection: Section = { lines: [] };
  const themeSection: Section = { lines: [] };

  for (const key of Object.keys(config)) {
    if (!KNOWN_TOP_LEVEL_KEYS.has(key)) {
      warnings.push(`Unknown config key ${quote(key)} is ignored.`);
    }
  }

  // 1. accent hue knob
  if (typeof config.accentH === 'number') {
    rootSection.lines.push(formatLine('--accent-h', config.accentH));
  }

  // 2. dark colour and shadow overrides
  emitColors('dark', config.color?.dark, darkSection, warnings);
  emitShadows('dark', config.shadow?.dark, darkSection);

  // 3. typography overrides (theme-invariant — emit on :root)
  const typographyGroups = [
    ['fontFamily', '--font-family-'],
    ['fontSize', '--font-size-'],
    ['fontWeight', '--font-weight-'],
    ['lineHeight', '--line-height-'],
    ['tracking', '--tracking-'],
  ] as const;
  for (const [group, prefix] of typographyGroups) {
    const values = config.typography?.[group];
    if (!values) continue;
    for (const [key, value] of Object.entries(values) as [string, string | number][]) {
      assertKey(`typography.${group}`, key);
      assertSafe(`typography.${group}.${key}`, value);
      rootSection.lines.push(formatLine(`${prefix}${kebab(key)}`, value));
    }
  }

  // A type step's line height reaches its `text-*` class through Tailwind's theme.
  for (const [key, value] of Object.entries(config.typography?.lineHeight ?? {})) {
    if (value === undefined || !Object.hasOwn(fontSize, key)) continue;
    const step = kebab(key);
    themeSection.lines.push(
      formatLine(`--text-${step}--line-height`, `var(--line-height-${step})`),
    );
  }

  // 4. radius overrides (theme-invariant)
  if (config.radius) {
    for (const [key, value] of Object.entries(config.radius)) {
      assertKey('radius', key);
      validateRadius(key, value);
      rootSection.lines.push(formatLine(`--radius-${kebab(key)}`, value));
    }
  }

  // 5. density overrides, as source variables on :root. The default
  // stylesheet's `data-density` rules read these, so they are never written
  // under a `data-density` or `data-theme` selector of their own.
  if (config.density) {
    for (const [mode, overrides] of Object.entries(config.density)) {
      if (mode !== 'comfortable' && mode !== 'touch') {
        warnings.push(`Unknown density ${quote(mode)} is ignored.`);
        continue;
      }
      if (!overrides) continue;
      for (const [key, value] of Object.entries(overrides)) {
        if (!Object.hasOwn(density, key)) {
          warnings.push(`Unknown density token ${quote(key)} in density.${mode} is ignored.`);
          continue;
        }
        assertKey(`density.${mode}`, key);
        validateLength(`density.${mode}.${key}`, value);
        rootSection.lines.push(formatLine(`--density-${mode}-${kebab(key)}`, value));
      }
    }
  }

  // 6. light colour and shadow overrides
  emitColors('light', config.color?.light, lightSection, warnings);
  emitShadows('light', config.shadow?.light, lightSection);

  const blocks: string[] = [];
  if (rootSection.lines.length > 0) {
    blocks.push([':root {', ...rootSection.lines, '}'].join('\n'));
  }
  if (darkSection.lines.length > 0) {
    blocks.push(
      [":root:not([data-theme='light']),", "[data-theme='dark'] {", ...darkSection.lines, '}'].join(
        '\n',
      ),
    );
  }
  if (lightSection.lines.length > 0) {
    blocks.push(["[data-theme='light'] {", ...lightSection.lines, '}'].join('\n'));
  }
  if (themeSection.lines.length > 0) {
    blocks.push([THEME_BLOCK_COMMENT, '@theme inline {', ...themeSection.lines, '}'].join('\n'));
  }

  if (blocks.length === 0) return { css: '', warnings };

  const header = `/* AUTO-GENERATED by \`shipit build-tokens\` from ${options.sourceConfig ?? 'ship-it.config.ts'} — do not edit by hand. */\n`;

  return { css: [header, blocks.join('\n\n')].join('\n') + '\n', warnings };
};

/** The override stylesheet alone; see `buildSparseOverride` for the warnings. */
export const emitSparseOverrideCss = (config: ShipItConfig, options: EmitOptions = {}): string =>
  buildSparseOverride(config, options).css;

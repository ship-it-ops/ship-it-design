import { accentH, colorSemanticDark, colorSemanticLight } from './color.js';
import type { ShipItConfig } from './config.js';
import { composite, contrastRatio, parseColor, resolveToken, type Rgb } from './contrast.js';
import { withDerivedAccent } from './emit-sparse.js';

/**
 * The contrast gate behind `shipit build-tokens --check`: resolve each theme
 * from the defaults and a config, then measure the role pairs that carry text
 * and the fills and rings that must stand out from a surface (WCAG 1.4.3 and
 * 1.4.11).
 */

type Theme = 'dark' | 'light';

export type PairResult = {
  theme: Theme;
  /** For example `onPrimary on primary`, `accentText on accentDim over panel-2`, `primary vs bg`. */
  pair: string;
  kind: 'text' | 'non-text';
  /** The ratio the pair must reach. */
  min: number;
  /** The measured ratio, or null when a colour could not be read. */
  ratio: number | null;
  status: 'pass' | 'fail' | 'unverified';
  /** For an unverified pair: the resolved value that could not be read. */
  value?: string;
};

export type CheckOptions = {
  /** The accent hue to measure at. Defaults to the config's `accentH`, then the default hue. */
  hue?: number;
};

const TEXT_MIN = 4.5;
const NON_TEXT_MIN = 3;

const SURFACES = ['bg', 'panel', 'panel-2'] as const;
const TEXT_ON_SURFACE = [
  'text',
  'textMuted',
  'textDim',
  'accentText',
  'okText',
  'warnText',
  'errText',
  'infoText',
] as const;
/** Text on a translucent plate laid over a surface. */
const TEXT_ON_PLATE = [
  ['accentText', 'accentDim'],
  ['accentSoftText', 'accentSoft'],
] as const;
/** Text on a solid fill. */
const TEXT_ON_FILL = [
  ['onPrimary', 'primary'],
  ['onAccent', 'accent'],
  ['okFg', 'ok'],
  ['warnFg', 'warn'],
  ['errFg', 'err'],
  ['infoFg', 'info'],
] as const;
/** Fills and rings that must reach 3:1 against each surface. `accent` is deliberately left out. */
const NON_TEXT = ['primary', 'focusRing', 'ok', 'warn', 'err', 'info'] as const;

/** A colour that could not be read, carrying the resolved value. */
class Unreadable {
  constructor(readonly value: string) {}
}

const themeMap = (theme: Theme, config: ShipItConfig): Record<string, string> => ({
  ...(theme === 'dark' ? colorSemanticDark : colorSemanticLight),
  ...withDerivedAccent(theme, config.color?.[theme] ?? {}),
});

const measureTheme = (theme: Theme, config: ShipItConfig, hue: number): PairResult[] => {
  const tokens = themeMap(theme, config);

  /** Resolve and parse a token; throws for a bad alias, returns Unreadable for an unknown form. */
  const read = (name: string) => {
    const value = resolveToken(tokens, tokens[name]!, hue);
    return parseColor(value) ?? new Unreadable(value);
  };

  /** An opaque backdrop: a surface, or a fill or plate composited over one. */
  const backdrop = (name: string, under?: Rgb): Rgb | Unreadable => {
    const color = read(name);
    if (color instanceof Unreadable) return color;
    if (under) return composite(color, under);
    // A surface must be opaque: there is nothing known beneath it.
    return color.alpha < 1 ? new Unreadable(tokens[name]!) : color.rgb;
  };

  const result = (
    pair: string,
    kind: PairResult['kind'],
    fgName: string,
    bg: Rgb | Unreadable,
  ): PairResult => {
    const min = kind === 'text' ? TEXT_MIN : NON_TEXT_MIN;
    const unverified = ({ value }: Unreadable): PairResult => ({
      theme,
      pair,
      kind,
      min,
      ratio: null,
      status: 'unverified',
      value,
    });
    if (bg instanceof Unreadable) return unverified(bg);
    const fg = read(fgName);
    if (fg instanceof Unreadable) return unverified(fg);
    const ratio = contrastRatio(composite(fg, bg), bg);
    return { theme, pair, kind, min, ratio, status: ratio >= min ? 'pass' : 'fail' };
  };

  const results: PairResult[] = [];
  for (const surface of SURFACES) {
    const base = backdrop(surface);
    for (const fg of TEXT_ON_SURFACE) results.push(result(`${fg} on ${surface}`, 'text', fg, base));
    for (const [fg, plate] of TEXT_ON_PLATE) {
      const plated = base instanceof Unreadable ? base : backdrop(plate, base);
      results.push(result(`${fg} on ${plate} over ${surface}`, 'text', fg, plated));
    }
    for (const fg of NON_TEXT) results.push(result(`${fg} vs ${surface}`, 'non-text', fg, base));
  }
  for (const [fg, fill] of TEXT_ON_FILL) {
    results.push(result(`${fg} on ${fill}`, 'text', fg, backdrop(fill)));
  }
  return results;
};

/**
 * Measure every role pair in both themes. Each theme starts from its defaults
 * with only its own overrides on top (dark overrides never reach light), with
 * the accent tints derived as the build derives them. Throws for an alias that
 * names no token and for an alias cycle.
 */
export const checkConfig = (config: ShipItConfig, options: CheckOptions = {}): PairResult[] => {
  const hue = options.hue ?? config.accentH ?? accentH;
  return [...measureTheme('dark', config, hue), ...measureTheme('light', config, hue)];
};

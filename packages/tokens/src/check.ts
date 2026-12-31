import { accentH, colorSemanticDark, colorSemanticLight } from './color.js';
import type { ShipItConfig } from './config.js';
import { composite, contrastRatio, parseColor, resolveToken, type Rgb } from './contrast.js';
import { withDerivedAccent } from './emit-sparse.js';

/**
 * The contrast gate behind `shipit build-tokens --check`: resolve each theme
 * from the defaults and a config, then measure the role pairs that carry text
 * and the fills and rings that must stand out from a surface (WCAG 1.4.3 and
 * 1.4.11). Text on the tints that components draw is measured apart, by
 * `checkTints`.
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

export const TEXT_MIN = 4.5;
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
/**
 * Text on a tint: a fill at this percentage of its own alpha, laid over a
 * surface, as in `bg-ok/15`. `check.test.ts` holds a copy of this list, and
 * `packages/ui/src/styles/status-text.test.ts` a copy that it compares with the
 * tints that the components draw: change all three together.
 */
export const TEXT_ON_TINT = [
  ['okText', 'ok', 15],
  ['warnText', 'warn', 15],
  ['errText', 'err', 15],
  ['infoText', 'info', 15],
  ['okText', 'ok', 18],
  ['warnText', 'warn', 18],
  ['errText', 'err', 18],
  ['infoText', 'info', 18],
  ['accentText', 'accent', 18],
  ['okText', 'ok', 25],
  ['warnText', 'warn', 25],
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

/** Reads the colours of one resolved theme and measures pairs of them. */
const themeMeasurer = (theme: Theme, config: ShipItConfig, hue: number) => {
  const tokens = themeMap(theme, config);

  /** Resolve and parse a token; throws for a bad alias, returns Unreadable for an unknown form. */
  const read = (name: string) => {
    const value = resolveToken(tokens, tokens[name]!, hue);
    return parseColor(value) ?? new Unreadable(value);
  };

  /**
   * An opaque backdrop: a surface, or a fill or plate composited over one, at
   * `percent` of its own alpha. `color-mix(in oklab, X, transparent N%)` only
   * lowers the alpha of X, so this is the colour a browser draws for a tint.
   */
  const backdrop = (name: string, under?: Rgb, percent = 100): Rgb | Unreadable => {
    const color = read(name);
    if (color instanceof Unreadable) return color;
    if (under) return composite({ ...color, alpha: (color.alpha * percent) / 100 }, under);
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

  return { backdrop, result };
};

const measureTheme = (theme: Theme, config: ShipItConfig, hue: number): PairResult[] => {
  const { backdrop, result } = themeMeasurer(theme, config, hue);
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

const measureTints = (theme: Theme, config: ShipItConfig, hue: number): PairResult[] => {
  const { backdrop, result } = themeMeasurer(theme, config, hue);
  return SURFACES.flatMap((surface) => {
    const base = backdrop(surface);
    return TEXT_ON_TINT.map(([fg, fill, percent]) => {
      const tint = base instanceof Unreadable ? base : backdrop(fill, base, percent);
      return result(`${fg} on ${percent}% ${fill} over ${surface}`, 'text', fg, tint);
    });
  });
};

const hueOf = (config: ShipItConfig, options: CheckOptions): number =>
  options.hue ?? config.accentH ?? accentH;

/**
 * Measure every role pair in both themes. Each theme starts from its defaults
 * with only its own overrides on top (dark overrides never reach light), with
 * the accent tints derived as the build derives them. Throws for an alias that
 * names no token and for an alias cycle.
 */
export const checkConfig = (config: ShipItConfig, options: CheckOptions = {}): PairResult[] => {
  const hue = hueOf(config, options);
  return [...measureTheme('dark', config, hue), ...measureTheme('light', config, hue)];
};

/**
 * Measure status and accent text on the tints of `TEXT_ON_TINT`, in both
 * themes, with the themes resolved and errors thrown as in `checkConfig`.
 */
export const checkTints = (config: ShipItConfig, options: CheckOptions = {}): PairResult[] => {
  const hue = hueOf(config, options);
  return [...measureTints('dark', config, hue), ...measureTints('light', config, hue)];
};

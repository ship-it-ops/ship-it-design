import { kebab } from './emit-css';

/**
 * Colour maths for WCAG contrast checks: parse the CSS colour forms the token
 * config accepts into linear sRGB, composite translucent colours, and measure
 * the contrast ratio. Not exported from the package entry; used by tests and
 * build-time checks.
 */

/** Linear-light sRGB channels, each 0–1. */
export type Rgb = [number, number, number];

export interface ParsedColor {
  rgb: Rgb;
  alpha: number;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const srgbToLinear = (channel: number) =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

const linearToSrgb = (channel: number) =>
  channel <= 0.0031308 ? channel * 12.92 : 1.055 * channel ** (1 / 2.4) - 0.055;

/** The fourteen colour names the config validator accepts, as `#rrggbb`. */
const NAMED: Record<string, string> = {
  red: '#ff0000',
  green: '#008000',
  blue: '#0000ff',
  black: '#000000',
  white: '#ffffff',
  gray: '#808080',
  grey: '#808080',
  orange: '#ffa500',
  yellow: '#ffff00',
  purple: '#800080',
  pink: '#ffc0cb',
  brown: '#a52a2a',
  cyan: '#00ffff',
  magenta: '#ff00ff',
};

/** A CSS number: digits after a dot are required, so `60.` is not one. */
const NUMBER = /^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/;

/** A plain number, or null. */
function num(token: string): number | null {
  return NUMBER.test(token) ? Number(token) : null;
}

/** A percentage as a fraction (`50%` → 0.5), or null. */
function percent(token: string): number | null {
  if (!token.endsWith('%')) return null;
  const value = num(token.slice(0, -1));
  return value === null ? null : value / 100;
}

/** A number, or a percentage scaled so 100% equals `full`. */
function numOrPercent(token: string, full: number): number | null {
  const fraction = percent(token);
  return fraction !== null ? fraction * full : num(token);
}

/** An alpha value: a number or a percentage, clamped to 0–1. */
function alphaValue(token: string): number | null {
  const value = numOrPercent(token, 1);
  return value === null ? null : clamp01(value);
}

/**
 * An HSL or HWB saturation, lightness, whiteness or blackness as a fraction.
 * The space form reads a bare number as a percentage (`60` → 0.6), as CSS
 * Color 4 does; the legacy comma form accepts only percentages.
 */
function hslComponent(token: string, legacy: boolean): number | null {
  const fraction = percent(token);
  if (fraction !== null || legacy) return fraction;
  const value = num(token);
  return value === null ? null : value / 100;
}

/** A hue in degrees: a bare number or one ending in `deg`. */
function hueValue(token: string): number | null {
  return num(token.endsWith('deg') ? token.slice(0, -3) : token);
}

/**
 * Split the inside of a colour function into its channels and optional alpha.
 * Accepts the legacy comma form (`a, b, c[, alpha]`) and the modern space form
 * (`a b c[ / alpha]`).
 */
function channels(body: string): { values: string[]; alpha: string | undefined } | null {
  if (body.includes(',')) {
    const parts = body.split(',').map((part) => part.trim());
    if (parts.length !== 3 && parts.length !== 4) return null;
    if (parts.some((part) => part === '' || /\s/.test(part))) return null;
    return { values: parts.slice(0, 3), alpha: parts[3] };
  }
  const [main, alpha, ...rest] = body.split('/').map((part) => part.trim());
  if (rest.length > 0 || main === undefined) return null;
  const values = main.split(/\s+/).filter(Boolean);
  if (values.length !== 3) return null;
  if (alpha !== undefined && (alpha === '' || /\s/.test(alpha))) return null;
  return { values, alpha };
}

/** Finish a parse from gamma-encoded sRGB channels (0–1) and an alpha token. */
function fromSrgb(gamma: Rgb, alphaToken: string | undefined): ParsedColor | null {
  const alpha = alphaToken === undefined ? 1 : alphaValue(alphaToken);
  if (alpha === null) return null;
  return { rgb: gamma.map((channel) => srgbToLinear(clamp01(channel))) as Rgb, alpha };
}

function parseHex(digits: string): ParsedColor | null {
  if (!/^[0-9a-f]+$/.test(digits)) return null;
  let pairs: string[];
  if (digits.length === 3 || digits.length === 4) {
    pairs = [...digits].map((digit) => digit + digit);
  } else if (digits.length === 6 || digits.length === 8) {
    pairs = digits.match(/../g)!;
  } else {
    return null;
  }
  const [r, g, b, a] = pairs.map((pair) => parseInt(pair, 16) / 255) as number[];
  return { rgb: [r!, g!, b!].map(srgbToLinear) as Rgb, alpha: a ?? 1 };
}

function parseOklch(body: string): ParsedColor | null {
  const parts = channels(body);
  if (!parts || body.includes(',')) return null;
  const lightness = numOrPercent(parts.values[0]!, 1);
  const chroma = numOrPercent(parts.values[1]!, 0.4);
  const hue = hueValue(parts.values[2]!);
  const alpha = parts.alpha === undefined ? 1 : alphaValue(parts.alpha);
  if (lightness === null || chroma === null || hue === null || alpha === null) return null;

  // OKLCH → OKLab → LMS → linear sRGB (Björn Ottosson's matrices).
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const rgb = [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map(clamp01) as Rgb;
  return { rgb, alpha };
}

function parseRgb(body: string): ParsedColor | null {
  const parts = channels(body);
  if (!parts) return null;
  // The legacy comma form takes three numbers or three percentages, never a mix.
  if (body.includes(',')) {
    const percents = parts.values.filter((token) => token.endsWith('%')).length;
    if (percents !== 0 && percents !== parts.values.length) return null;
  }
  const values = parts.values.map((token) => numOrPercent(token, 255));
  if (values.some((value) => value === null)) return null;
  return fromSrgb(values.map((value) => value! / 255) as Rgb, parts.alpha);
}

/** Gamma-encoded sRGB for an HSL colour: hue in degrees, saturation and lightness 0–1. */
function hueToSrgb(hue: number, saturation: number, lightness: number): Rgb {
  const h = (((hue % 360) + 360) % 360) / 30;
  const k = (n: number) => (n + h) % 12;
  const a = saturation * Math.min(lightness, 1 - lightness);
  const f = (n: number) => lightness - a * Math.max(-1, Math.min(k(n) - 3, 9 - k(n), 1));
  return [f(0), f(8), f(4)];
}

function parseHsl(body: string): ParsedColor | null {
  const parts = channels(body);
  if (!parts) return null;
  const hue = hueValue(parts.values[0]!);
  const legacy = body.includes(',');
  const saturation = hslComponent(parts.values[1]!, legacy);
  const lightness = hslComponent(parts.values[2]!, legacy);
  if (hue === null || saturation === null || lightness === null) return null;
  return fromSrgb(hueToSrgb(hue, clamp01(saturation), clamp01(lightness)), parts.alpha);
}

function parseHwb(body: string): ParsedColor | null {
  const parts = channels(body);
  if (!parts || body.includes(',')) return null;
  const hue = hueValue(parts.values[0]!);
  let white = hslComponent(parts.values[1]!, false);
  let black = hslComponent(parts.values[2]!, false);
  if (hue === null || white === null || black === null) return null;
  white = clamp01(white);
  black = clamp01(black);
  if (white + black >= 1) {
    const grey = white / (white + black);
    return fromSrgb([grey, grey, grey], parts.alpha);
  }
  const pure = hueToSrgb(hue, 1, 0.5);
  return fromSrgb(
    pure.map((channel) => channel * (1 - white! - black!) + white!) as Rgb,
    parts.alpha,
  );
}

/** Split on commas that are not inside parentheses. */
function topLevelArgs(body: string): string[] {
  const args: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (char === '(') depth++;
    else if (char === ')') depth--;
    else if (char === ',' && depth === 0) {
      args.push(body.slice(start, i).trim());
      start = i + 1;
    }
  }
  args.push(body.slice(start).trim());
  return args;
}

/** One `color-mix` argument: a colour and its optional trailing percentage. */
function mixArg(arg: string): { color: string; weight: number | null } {
  const match = /^(.*?)\s+([^\s()]+%)$/.exec(arg);
  if (match) {
    const weight = percent(match[2]!);
    if (weight !== null) return { color: match[1]!.trim(), weight };
  }
  return { color: arg, weight: null };
}

/**
 * `color-mix(in <space>, <colour> P%, transparent)`: mixing with transparent
 * (premultiplied, as the spec does) keeps the colour and scales its alpha.
 * Weights follow CSS Color 5: a missing one is 100% minus the other (50% each
 * when both are missing), they are normalised to sum to 100%, and a sum below
 * 100% also multiplies the result's alpha by that sum. A mix of two opaque
 * colours is not supported.
 */
function parseColorMix(body: string): ParsedColor | null {
  const args = topLevelArgs(body);
  if (args.length !== 3) return null;
  if (!/^in\s+(?:oklab|oklch|srgb)$/.test(args[0]!)) return null;
  const first = mixArg(args[1]!);
  const second = mixArg(args[2]!);
  const [color, clear] =
    second.color === 'transparent'
      ? [first, second]
      : first.color === 'transparent'
        ? [second, first]
        : [];
  if (!color || !clear || color.color === 'transparent') return null;
  const parsed = parseColor(color.color);
  if (!parsed) return null;
  const p1 = color.weight ?? (clear.weight !== null ? 1 - clear.weight : 0.5);
  const p2 = clear.weight ?? 1 - p1;
  if (p1 < 0 || p1 > 1 || p2 < 0 || p2 > 1) return null;
  const sum = p1 + p2;
  if (sum <= 0) return null;
  const share = p1 / sum;
  const alphaScale = Math.min(1, sum);
  return { rgb: parsed.rgb, alpha: clamp01(parsed.alpha * share * alphaScale) };
}

/**
 * Parse a CSS colour into linear sRGB and alpha. Returns null for any form it
 * cannot read, including `var()` (resolve it with `resolveToken` first).
 */
export function parseColor(value: string): ParsedColor | null {
  const color = value.trim().toLowerCase();
  if (color === 'transparent') return { rgb: [0, 0, 0], alpha: 0 };
  const named = NAMED[color];
  if (named) return parseHex(named.slice(1));
  if (color.startsWith('#')) return parseHex(color.slice(1));

  const fn = /^([a-z-]+)\((.*)\)$/s.exec(color);
  if (!fn) return null;
  const [, name, body] = fn as unknown as [string, string, string];
  switch (name) {
    case 'oklch':
      return parseOklch(body.trim());
    case 'rgb':
    case 'rgba':
      return parseRgb(body.trim());
    case 'hsl':
    case 'hsla':
      return parseHsl(body.trim());
    case 'hwb':
      return parseHwb(body.trim());
    case 'color-mix':
      return parseColorMix(body.trim());
    default:
      return null;
  }
}

/**
 * Blend a translucent colour over an opaque backdrop the way browsers do: in
 * gamma-encoded sRGB, mixed by alpha. Both inputs and the result are linear.
 */
export function composite(fg: ParsedColor, backdrop: Rgb): Rgb {
  const alpha = clamp01(fg.alpha);
  return fg.rgb.map((channel, i) =>
    srgbToLinear(linearToSrgb(channel) * alpha + linearToSrgb(backdrop[i]!) * (1 - alpha)),
  ) as Rgb;
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

/** WCAG contrast ratio of two opaque linear-sRGB colours, 1–21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Follow `var(--color-<kebab-name>)` aliases through a theme map to a literal
 * colour, then fill in `var(--accent-h)` with `hue`. Throws for an alias that
 * names no token and for an alias cycle.
 */
export function resolveToken(theme: Record<string, string>, value: string, hue: number): string {
  const seen = new Set<string>();
  let current = value;
  for (;;) {
    const alias = /^\s*var\(--color-([a-z0-9-]+)\)\s*$/.exec(current);
    if (!alias) break;
    const key = Object.keys(theme).find((name) => kebab(name) === alias[1]);
    if (key === undefined) throw new Error(`${current} names no colour token`);
    if (seen.has(key)) throw new Error(`${value} is part of an alias cycle through ${key}`);
    seen.add(key);
    current = theme[key]!;
  }
  return current.replaceAll('var(--accent-h)', String(hue));
}

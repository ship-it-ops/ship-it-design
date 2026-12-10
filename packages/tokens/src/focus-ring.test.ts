import { describe, expect, it } from 'vitest';

import { colorSemanticDark, colorSemanticLight } from './color';
import { kebab } from './emit-css';

/**
 * The focus ring is often a control's only focus indicator, so it has to reach
 * 3:1 against whatever it is drawn on (WCAG 1.4.11). The accent hue is a
 * consumer knob (`--accent-h`), so the ring is measured at every hue, not just
 * the default.
 */
const MIN_CONTRAST = 3;
const SURFACES = ['bg', 'panel', 'panel-2'] as const;

type Theme = Record<string, string>;
type Rgb = [number, number, number];

/** Follow `var(--color-x)` aliases to a literal colour, with the hue filled in. */
function resolve(value: string, theme: Theme, hue: number): string {
  const alias = /^var\(--color-([a-z0-9-]+)\)$/.exec(value);
  if (alias) {
    const key = Object.keys(theme).find((name) => kebab(name) === alias[1]);
    if (key === undefined) throw new Error(`${value} names no colour token`);
    return resolve(theme[key]!, theme, hue);
  }
  return value.replace('var(--accent-h)', String(hue));
}

const srgbToLinear = (channel: number) =>
  channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;

/** Linear sRGB for an opaque `#rrggbb` or `oklch(L C H)` colour. */
function toLinearRgb(color: string): Rgb {
  const hex = /^#([0-9a-f]{6})$/i.exec(color);
  if (hex) {
    const value = parseInt(hex[1]!, 16);
    return [(value >> 16) & 255, (value >> 8) & 255, value & 255].map((channel) =>
      srgbToLinear(channel / 255),
    ) as Rgb;
  }
  const oklch = /^oklch\(([\d.]+) ([\d.]+) ([\d.]+)\)$/.exec(color);
  if (!oklch) throw new Error(`Expected an opaque hex or oklch colour, got "${color}"`);
  const [lightness, chroma, hue] = oklch.slice(1).map(Number) as Rgb;
  const a = chroma * Math.cos((hue * Math.PI) / 180);
  const b = chroma * Math.sin((hue * Math.PI) / 180);
  const l = (lightness + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (lightness - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (lightness - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ].map((channel) => Math.min(1, Math.max(0, channel))) as Rgb;
}

const luminance = ([r, g, b]: Rgb) => 0.2126 * r + 0.7152 * g + 0.0722 * b;

function contrast(first: string, second: string): number {
  const [lighter, darker] = [luminance(toLinearRgb(first)), luminance(toLinearRgb(second))].sort(
    (x, y) => y - x,
  ) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

describe('contrast helper', () => {
  it('matches the known black-on-white and mid-grey ratios', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });

  it('reads oklch the same as its hex equivalent', () => {
    // oklch(0.6279 0.2577 29.23) is sRGB red, #ff0000.
    expect(contrast('oklch(0.6279 0.2577 29.23)', '#ffffff')).toBeCloseTo(
      contrast('#ff0000', '#ffffff'),
      1,
    );
  });
});

describe.each([
  ['dark', colorSemanticDark as Theme],
  ['light', colorSemanticLight as Theme],
])('focus ring, %s theme', (_name, theme) => {
  it.each(SURFACES)('reaches 3:1 on `%s` at every accent hue', (surface) => {
    const failures: string[] = [];
    for (let hue = 0; hue < 360; hue += 5) {
      const ratio = contrast(
        resolve(theme.focusRing!, theme, hue),
        resolve(theme[surface]!, theme, hue),
      );
      if (ratio < MIN_CONTRAST) failures.push(`hue ${hue}: ${ratio.toFixed(2)}:1`);
    }
    expect(failures).toEqual([]);
  });
});

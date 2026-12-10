import { describe, expect, it } from 'vitest';

import { composite, contrastRatio, parseColor, resolveToken, type Rgb } from './contrast';

const WHITE: Rgb = [1, 1, 1];

/** Linear sRGB of a colour that must parse. */
const rgb = (value: string): Rgb => {
  const parsed = parseColor(value);
  if (!parsed) throw new Error(`Expected "${value}" to parse`);
  return parsed.rgb;
};

const expectSameColor = (actual: string, expected: string) => {
  const a = parseColor(actual);
  const b = parseColor(expected);
  expect(a).not.toBeNull();
  expect(b).not.toBeNull();
  a!.rgb.forEach((channel, i) => expect(channel).toBeCloseTo(b!.rgb[i]!, 5));
  expect(a!.alpha).toBeCloseTo(b!.alpha, 5);
};

describe('contrastRatio', () => {
  it('matches the known black-on-white and mid-grey ratios', () => {
    expect(contrastRatio(rgb('#000000'), rgb('#ffffff'))).toBeCloseTo(21, 5);
    expect(contrastRatio(rgb('#767676'), rgb('#ffffff'))).toBeCloseTo(4.54, 2);
  });

  it('does not depend on argument order', () => {
    expect(contrastRatio(rgb('#ffffff'), rgb('#767676'))).toBeCloseTo(4.54, 2);
  });

  it('reads oklch the same as its hex equivalent', () => {
    // oklch(0.6279 0.2577 29.23) is sRGB red, #ff0000.
    expect(contrastRatio(rgb('oklch(0.6279 0.2577 29.23)'), WHITE)).toBeCloseTo(
      contrastRatio(rgb('#ff0000'), WHITE),
      1,
    );
  });
});

describe('parseColor', () => {
  it.each(['hsl(0 100% 50%)', 'hwb(0 0% 0%)', 'red'])('reads %s as #ff0000', (value) => {
    expectSameColor(value, '#ff0000');
  });

  it.each([
    ['#f00', '#ff0000'],
    ['#f008', '#ff000088'],
    ['#FF0000', '#ff0000'],
    ['#ff000080', `rgb(255 0 0 / ${128 / 255})`],
    ['oklch(62.79% 0.2577 29.23)', 'oklch(0.6279 0.2577 29.23)'],
    ['oklch(0.5 0.1 200 / 0.4)', 'oklch(0.5 0.1 200 / 40%)'],
    ['rgb(255, 0, 0)', '#ff0000'],
    ['rgb(255 0 0)', '#ff0000'],
    ['rgb(100% 0% 0%)', '#ff0000'],
    ['rgba(255, 0, 0, 0.5)', 'rgb(255 0 0 / 50%)'],
    ['rgba(255 0 0 / 0.5)', 'rgb(255, 0, 0, 0.5)'],
    ['hsl(120, 100%, 25%)', 'rgb(0 127.5 0)'],
    ['hsla(240, 100%, 50%, 0.5)', 'rgba(0, 0, 255, 0.5)'],
    ['hsla(240 100% 50% / 50%)', 'rgba(0, 0, 255, 0.5)'],
    ['hsl(120deg 100% 25%)', 'rgb(0 50% 0)'],
    ['hwb(240 0% 0%)', 'blue'],
    ['hwb(0 100% 100%)', 'rgb(50% 50% 50%)'],
    ['hwb(0 0% 0% / 0.25)', 'rgba(255, 0, 0, 0.25)'],
    ['color-mix(in oklab, #ff0000 20%, transparent)', 'rgba(255, 0, 0, 0.2)'],
    ['color-mix(in oklch, oklch(0.5 0.1 200) 40%, transparent)', 'oklch(0.5 0.1 200 / 0.4)'],
    ['color-mix(in srgb, rgb(0 0 255) 75%, transparent)', 'rgba(0, 0, 255, 0.75)'],
    ['color-mix(in oklab, transparent 70%, #ff0000)', 'rgba(255, 0, 0, 0.3)'],
    ['color-mix(in oklab, #ff0000, transparent)', 'rgba(255, 0, 0, 0.5)'],
  ])('reads %s', (value, equivalent) => {
    expectSameColor(value, equivalent);
  });

  it.each([
    ['green', '#008000'],
    ['blue', '#0000ff'],
    ['black', '#000000'],
    ['white', '#ffffff'],
    ['gray', '#808080'],
    ['grey', '#808080'],
    ['orange', '#ffa500'],
    ['yellow', '#ffff00'],
    ['purple', '#800080'],
    ['pink', '#ffc0cb'],
    ['brown', '#a52a2a'],
    ['cyan', '#00ffff'],
    ['magenta', '#ff00ff'],
  ])('reads the named colour %s', (name, hex) => {
    expectSameColor(name, hex);
  });

  it('reads transparent as zero alpha', () => {
    expect(parseColor('transparent')).toEqual({ rgb: [0, 0, 0], alpha: 0 });
  });

  it('reads hex alpha', () => {
    expect(parseColor('#00000080')!.alpha).toBeCloseTo(128 / 255, 5);
    expect(parseColor('#0008')!.alpha).toBeCloseTo(0x88 / 255, 5);
    expect(parseColor('#000')!.alpha).toBe(1);
  });

  it.each([
    'lab(50% 0 0)',
    'lch(50% 0 0)',
    'oklab(0.5 0 0)',
    'color(srgb 1 0 0)',
    'color-mix(in oklab, #ff0000 50%, #0000ff)',
    'color-mix(in hsl, #ff0000 50%, transparent)',
    'currentColor',
    'inherit',
    'rebeccapurple',
    'var(--color-accent)',
    '#ff000',
    '#gggggg',
    'rgb(255 0)',
    'rgb(255, 0 0)',
    'oklch(0.5 0.1)',
    // CSS rejects a number ending in a dot.
    'hsl(220 60. 20)',
    'rgb(255. 0 0)',
    // The legacy comma rgb() form may not mix numbers and percentages.
    'rgb(255, 50%, 0)',
    'rgba(255, 0, 50%, 0.5)',
    '',
  ])('returns null for %s', (value) => {
    expect(parseColor(value)).toBeNull();
  });

  it('reads bare-number hsl saturation and lightness as percentages, as CSS does', () => {
    expectSameColor('hsl(220 60 20)', 'hsl(220 60% 20%)');
    // A browser renders #111 on hsl(220 60% 20%) at about 1.32:1, not white's 18.9:1.
    expect(contrastRatio(rgb('#111111'), rgb('hsl(220 60 20)'))).toBeCloseTo(1.3, 1);
  });

  it('reads bare-number hwb whiteness and blackness as percentages, as CSS does', () => {
    expectSameColor('hwb(220 10 70)', 'hwb(220 10% 70%)');
    expect(contrastRatio(rgb('#111111'), rgb('hwb(220 10 70)'))).toBeLessThan(2);
  });

  it.each(['hsl(220, 60, 20)', 'hsla(220, 60, 20, 0.5)', 'hwb(220, 10, 70)'])(
    'returns null for the bare-number comma form %s, which browsers reject',
    (value) => {
      expect(parseColor(value)).toBeNull();
    },
  );

  it('normalises two color-mix weights that sum below 100% and scales alpha by the sum', () => {
    expect(parseColor('color-mix(in oklab, red 12%, transparent 50%)')!.alpha).toBeCloseTo(0.12, 5);
    expect(parseColor('color-mix(in oklab, transparent 50%, red 12%)')!.alpha).toBeCloseTo(0.12, 5);
  });

  it('keeps the single-weight color-mix the build emits at that weight', () => {
    expect(parseColor('color-mix(in oklab, red 12%, transparent)')!.alpha).toBeCloseTo(0.12, 5);
  });

  it('normalises two color-mix weights that sum above 100% without scaling alpha', () => {
    expect(parseColor('color-mix(in oklab, red 60%, transparent 60%)')!.alpha).toBeCloseTo(0.5, 5);
  });

  it('returns null for a color-mix whose weights sum to zero', () => {
    expect(parseColor('color-mix(in oklab, red 0%, transparent 0%)')).toBeNull();
  });
});

describe('composite', () => {
  it('blends in gamma-encoded sRGB, as browsers do', () => {
    const halfBlack = composite({ rgb: rgb('#000000'), alpha: 0.5 }, WHITE);
    expect(
      Math.abs(contrastRatio(halfBlack, WHITE) - contrastRatio(rgb('#808080'), WHITE)),
    ).toBeLessThan(0.05);
  });

  it('leaves an opaque colour unchanged and a transparent one invisible', () => {
    const red = rgb('#ff0000');
    composite({ rgb: red, alpha: 1 }, WHITE).forEach((channel, i) =>
      expect(channel).toBeCloseTo(red[i]!, 5),
    );
    composite(parseColor('transparent')!, red).forEach((channel, i) =>
      expect(channel).toBeCloseTo(red[i]!, 5),
    );
  });
});

describe('resolveToken', () => {
  const theme = {
    accent: 'oklch(0.5 0.1 var(--accent-h))',
    focusRing: 'var(--color-accent)',
    outline: 'var(--color-focus-ring)',
    loopA: 'var(--color-loop-b)',
    loopB: 'var(--color-loop-a)',
    missing: 'var(--color-nope)',
  };

  it('follows a two-step alias and fills in the hue', () => {
    expect(resolveToken(theme, theme.outline, 250)).toBe('oklch(0.5 0.1 250)');
  });

  it('returns a literal colour as is', () => {
    expect(resolveToken(theme, '#123456', 0)).toBe('#123456');
  });

  it('throws on an alias that names no token', () => {
    expect(() => resolveToken(theme, theme.missing, 0)).toThrow(
      'var(--color-nope) names no colour token',
    );
  });

  it('throws on an alias cycle', () => {
    expect(() => resolveToken(theme, theme.loopA, 0)).toThrow(/cycle/);
  });
});

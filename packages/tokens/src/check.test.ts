import { describe, expect, it } from 'vitest';

import { checkConfig, type PairResult } from './check';
import { colorSemanticLight } from './color';

const failing = (results: PairResult[]) => results.filter((result) => result.status === 'fail');
const unverified = (results: PairResult[]) =>
  results.filter((result) => result.status === 'unverified');

describe('checkConfig', () => {
  it('measures 54 pairs in each theme', () => {
    const results = checkConfig({});
    expect(results.filter((result) => result.theme === 'dark')).toHaveLength(54);
    expect(results.filter((result) => result.theme === 'light')).toHaveLength(54);
    expect(results.map((result) => result.pair)).toContain('onPrimary on primary');
    expect(results.map((result) => result.pair)).toContain('accentText on accentDim over panel-2');
    expect(results.map((result) => result.pair)).toContain('primary vs bg');
    expect(results.map((result) => result.pair)).not.toContain('accent vs bg');
  });

  it('passes the default themes at every accent hue', () => {
    const problems: string[] = [];
    for (let hue = 0; hue < 360; hue += 5) {
      for (const result of checkConfig({}, { hue })) {
        if (result.status !== 'pass') {
          problems.push(`hue ${hue} ${result.theme}: ${result.pair} ${result.status}`);
        }
      }
    }
    expect(problems).toEqual([]);
  });

  it('fails exactly on onPrimary on primary when both are the same colour', () => {
    const results = checkConfig({
      color: { light: { primary: '#222222', onPrimary: '#222222' } },
    });
    expect(failing(results).map(({ theme, pair }) => ({ theme, pair }))).toEqual([
      { theme: 'light', pair: 'onPrimary on primary' },
    ]);
    const [result] = failing(results);
    expect(result!.kind).toBe('text');
    expect(result!.min).toBe(4.5);
    expect(result!.ratio).toBeCloseTo(1, 5);
  });

  it('measures colours written with hsl()', () => {
    const results = checkConfig({
      color: { light: { bg: 'hsl(0 0% 98%)', text: 'hsl(240, 6%, 6%)' } },
    });
    const pair = results.find((result) => result.theme === 'light' && result.pair === 'text on bg');
    expect(pair!.status).toBe('pass');
    expect(pair!.ratio).toBeGreaterThan(4.5);
    expect(unverified(results)).toEqual([]);
  });

  it('marks pairs with an unreadable colour as unverified, not failing', () => {
    const results = checkConfig({ color: { dark: { text: 'lab(90% 0 0)' } } });
    const textPairs = results.filter(
      (result) => result.theme === 'dark' && result.pair.startsWith('text on '),
    );
    expect(textPairs).toHaveLength(3);
    for (const pair of textPairs) {
      expect(pair.status).toBe('unverified');
      expect(pair.ratio).toBeNull();
      expect(pair.value).toBe('lab(90% 0 0)');
    }
    expect(unverified(results)).toEqual(textPairs);
    expect(failing(results)).toEqual([]);
  });

  it('throws for an alias that names no token', () => {
    expect(() => checkConfig({ color: { dark: { text: 'var(--color-nope)' } } })).toThrow(
      /names no colour token/,
    );
  });

  it('throws for an alias cycle', () => {
    expect(() =>
      checkConfig({
        color: {
          light: { text: 'var(--color-text-muted)', textMuted: 'var(--color-text)' },
        },
      }),
    ).toThrow(/alias cycle/);
  });

  it('never applies a dark override to the light theme', () => {
    const light = (results: PairResult[]) => results.filter((result) => result.theme === 'light');
    const before = light(checkConfig({}));
    const after = light(
      checkConfig({ color: { dark: { bg: '#ffffff', text: '#ffffff', accent: '#7c3aed' } } }),
    );
    expect(after).toEqual(before);
  });

  it('derives the accent tints from an overridden accent', () => {
    const ratio = (results: PairResult[]) =>
      results.find(
        (result) => result.theme === 'light' && result.pair === 'accentText on accentDim over bg',
      )!.ratio;
    // A black accent darkens the derived `accentDim` plate under the default accent text.
    expect(ratio(checkConfig({ color: { light: { accent: '#000000' } } }))).toBeLessThan(
      ratio(checkConfig({}))!,
    );
  });

  it('uses the config hue when no hue option is given', () => {
    expect(checkConfig({ accentH: 40 })).toEqual(checkConfig({}, { hue: 40 }));
  });

  it('measures at the hue it is given, preferring the hue option over the config', () => {
    const ratio = (results: PairResult[]) =>
      results.find((result) => result.theme === 'dark' && result.pair === 'accentText on bg')!
        .ratio!;
    expect(ratio(checkConfig({}, { hue: 0 }))).not.toBeCloseTo(
      ratio(checkConfig({}, { hue: 180 })),
      3,
    );
    expect(ratio(checkConfig({ accentH: 40 }))).not.toBeCloseTo(ratio(checkConfig({})), 3);
    expect(ratio(checkConfig({ accentH: 40 }, { hue: 180 }))).toBe(
      ratio(checkConfig({}, { hue: 180 })),
    );
    expect(ratio(checkConfig({ accentH: 40 }, { hue: 180 }))).not.toBeCloseTo(
      ratio(checkConfig({ accentH: 40 })),
      3,
    );
  });

  it('fails a focus ring that matches the surface it sits on', () => {
    const results = checkConfig({ color: { light: { focusRing: colorSemanticLight.bg } } });
    const pair = results.find(
      (result) => result.theme === 'light' && result.pair === 'focusRing vs bg',
    );
    expect(pair).toMatchObject({ status: 'fail', kind: 'non-text', min: 3 });
  });

  it('passes a non-text pair at 3:1, below the 4.5:1 text minimum', () => {
    const results = checkConfig({ color: { light: { focusRing: '#8a8a8a' } } });
    const pair = results.find(
      (result) => result.theme === 'light' && result.pair === 'focusRing vs bg',
    )!;
    expect(pair.ratio).toBeGreaterThan(3);
    expect(pair.ratio).toBeLessThan(4.5);
    expect(pair).toMatchObject({ status: 'pass', kind: 'non-text', min: 3 });
  });
});

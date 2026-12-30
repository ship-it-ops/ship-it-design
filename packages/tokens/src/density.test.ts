import { describe, expect, it } from 'vitest';

import { density, type DensityMode } from './density';
import { buildTokenCss, kebab } from './emit-css';

const css = buildTokenCss();
const tokens = Object.entries(density);

const COMFORTABLE = ":root,\n[data-density='comfortable'],\n[data-density='auto'] {";
const TOUCH = ":root[data-density='touch'],\n[data-density='touch'] {";
const AUTO = "@media (pointer: coarse) {\n  :root[data-density='auto'],\n  [data-density='auto'] {";

const RULES: { name: string; opening: string; mode: DensityMode }[] = [
  { name: 'comfortable', opening: COMFORTABLE, mode: 'comfortable' },
  { name: 'touch', opening: TOUCH, mode: 'touch' },
  { name: 'auto under a coarse pointer', opening: AUTO, mode: 'touch' },
];

/** The trimmed declarations of the rule that opens with `opening`, up to its first `}`. */
const declarationsOf = (opening: string): string[] => {
  const start = css.indexOf(opening);
  if (start === -1) throw new Error(`No rule opens with: ${opening}`);
  return css
    .slice(start + opening.length, css.indexOf('}', start))
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.startsWith('--'));
};

describe('density tokens', () => {
  it('gives every token a comfortable and a touch value', () => {
    expect(tokens).toHaveLength(67);
    for (const [name, values] of tokens) {
      for (const value of [values.comfortable, values.touch]) {
        expect(value, name).not.toBe('');
        expect(value, name).not.toMatch(/[;{}]/);
      }
    }
  });

  it('keeps the values the components rendered', () => {
    expect(density.controlHMd).toEqual({ comfortable: '32px', touch: 'var(--touch-min)' });
    expect(density.chipH.touch).toBe('32px');
    expect(density.switchTrackHMd.comfortable).toBe('20px');
    expect(density.switchTravelMd.touch).toBe('20px');
  });

  it('holds the minimum sizes and tap areas', () => {
    expect(density.tapMin).toEqual({ comfortable: 'auto', touch: 'var(--touch-min)' });
    expect(density.tapArea).toEqual({ comfortable: '0px', touch: 'var(--touch-min)' });
    expect(density.toggleTapArea).toEqual({ comfortable: '24px', touch: 'var(--touch-min)' });
    expect(density.pickerMinH).toEqual({ comfortable: 'auto', touch: '52px' });
    expect(density.tableCheckSize).toEqual({ comfortable: 'auto', touch: '22px' });
  });
});

describe('density scope rules', () => {
  it('writes the three selector lists as given', () => {
    expect(css).toContain(`\n\n${COMFORTABLE}\n`);
    expect(css).toContain(`\n\n${TOUCH}\n`);
    expect(css).toContain(`\n\n${AUTO}\n`);
  });

  it('places the rules after the light theme, in order, before reduced motion', () => {
    const light = css.indexOf("[data-theme='light'] {");
    const comfortable = css.indexOf(COMFORTABLE);
    const touch = css.indexOf(TOUCH);
    const coarse = css.indexOf('@media (pointer: coarse)');
    const reducedMotion = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(light).toBeGreaterThan(-1);
    expect(light).toBeLessThan(comfortable);
    expect(comfortable).toBeLessThan(touch);
    expect(touch).toBeLessThan(coarse);
    expect(coarse).toBeLessThan(reducedMotion);
  });

  for (const rule of RULES) {
    it(`the ${rule.name} rule reads each token's ${rule.mode} source variable with its value as the fallback`, () => {
      const declarations = declarationsOf(rule.opening);
      expect(declarations).toHaveLength(tokens.length);
      for (const [name, values] of tokens) {
        const property = kebab(name);
        expect(declarations).toContain(
          `--${property}: var(--density-${rule.mode}-${property}, ${values[rule.mode]});`,
        );
      }
    });
  }

  it('declares no source variable', () => {
    expect(css).not.toMatch(/(^|[{;])\s*--density-/m);
  });
});

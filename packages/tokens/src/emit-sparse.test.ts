import { describe, expect, it } from 'vitest';

import type { ShipItConfig } from './config';
import { buildSparseOverride, emitSparseOverrideCss, withDerivedAccent } from './emit-sparse';

describe('emitSparseOverrideCss', () => {
  it('emits an empty result when the config has no overrides', () => {
    const css = emitSparseOverrideCss({});
    expect(css.trim()).toBe('');
  });

  it('emits the accent-h knob inside :root', () => {
    const css = emitSparseOverrideCss({ accentH: 280 });
    expect(css).toContain(':root {');
    expect(css).toContain('--accent-h: 280;');
  });

  it('emits dark color overrides under a selector a light root does not match', () => {
    const css = emitSparseOverrideCss({ color: { dark: { panel: '#0d0f14' } } });
    expect(css).toContain(
      ":root:not([data-theme='light']),\n[data-theme='dark'] {\n  --color-panel: #0d0f14;\n}",
    );
    expect(css).not.toMatch(/(^|\n):root \{/);
  });

  it('keeps theme-invariant overrides on :root and out of the dark block', () => {
    const css = emitSparseOverrideCss({
      accentH: 280,
      color: { dark: { panel: '#0d0f14' } },
      typography: { fontSize: { body: '14px' } },
    });
    expect(css).toContain(':root {\n  --accent-h: 280;\n  --font-size-body: 14px;\n}');
  });

  it('omits a block that has no lines', () => {
    const css = emitSparseOverrideCss({ color: { light: { panel: '#ffffff' } } });
    expect(css).not.toContain(':root');
    expect(css).toContain("[data-theme='light'] {\n  --color-panel: #ffffff;\n}");
  });

  it('emits light color overrides under [data-theme="light"]', () => {
    const css = emitSparseOverrideCss({
      color: { light: { accent: 'oklch(0.42 0.14 280)' } },
    });
    expect(css).toMatch(
      /\[data-theme='light'\]\s*\{[\s\S]*--color-accent:\s*oklch\(0\.42 0\.14 280\);[\s\S]*\}/,
    );
  });

  it('emits typography overrides without prefix collisions', () => {
    const css = emitSparseOverrideCss({
      typography: {
        fontFamily: { sans: '"Söhne", system-ui, sans-serif' },
        fontSize: { body: '14px' },
        fontWeight: { semibold: 550 },
        lineHeight: { normal: 1.55 },
        tracking: { tight: '-0.4px' },
      },
    });
    expect(css).toContain('--font-family-sans: "Söhne", system-ui, sans-serif;');
    expect(css).toContain('--font-size-body: 14px;');
    expect(css).toContain('--font-weight-semibold: 550;');
    expect(css).toContain('--line-height-normal: 1.55;');
    expect(css).toContain('--tracking-tight: -0.4px;');
  });

  it('emits a header comment naming the source config path', () => {
    const css = emitSparseOverrideCss({ accentH: 280 }, { sourceConfig: 'ship-it.config.ts' });
    expect(css).toMatch(/AUTO-GENERATED.*ship-it\.config\.ts/);
  });

  it('preserves source-order of keys for deterministic diffs', () => {
    // The :root block (accentH, then typography), then dark colours, then light
    // colours — whatever the key order in the config.
    const css = emitSparseOverrideCss({
      color: { light: { panel: '#ffffff' }, dark: { panel: '#0d0f14' } },
      typography: { fontSize: { body: '14px' } },
      accentH: 280,
    });
    const accentIdx = css.indexOf('--accent-h');
    const fontIdx = css.indexOf('--font-size-body');
    const darkIdx = css.indexOf('--color-panel: #0d0f14');
    const lightIdx = css.indexOf('--color-panel: #ffffff');
    expect(accentIdx).toBeGreaterThan(-1);
    expect(accentIdx).toBeLessThan(fontIdx);
    expect(fontIdx).toBeLessThan(darkIdx);
    expect(darkIdx).toBeLessThan(lightIdx);
  });

  it('throws when a color value is not a valid CSS color', () => {
    const cfg: ShipItConfig = { color: { dark: { panel: 'not-a-color' } } };
    expect(() => emitSparseOverrideCss(cfg)).toThrow(/Invalid CSS color/);
  });

  it('accepts a role set to another role', () => {
    const css = emitSparseOverrideCss({
      color: { dark: { focusRing: 'var(--color-accent-text)' } },
    });
    expect(css).toContain('--color-focus-ring: var(--color-accent-text);');
  });

  it('emits radius overrides on :root', () => {
    const css = emitSparseOverrideCss({ radius: { md: '6px', base: '0.75rem', full: '0' } });
    expect(css).toContain(
      ':root {\n  --radius-md: 6px;\n  --radius-base: 0.75rem;\n  --radius-full: 0;\n}',
    );
  });

  it('emits a heading font family on :root', () => {
    const css = emitSparseOverrideCss({
      typography: { fontFamily: { heading: '"Fraunces Variable", serif' } },
    });
    expect(css).toContain(':root {\n  --font-family-heading: "Fraunces Variable", serif;\n}');
  });

  it('emits each theme shadow in its own block, mapping the names', () => {
    const css = emitSparseOverrideCss({
      shadow: {
        dark: { sm: '0 1px 2px #000', base: '0 4px 8px #000', lg: '0 8px 16px #000' },
        light: { base: '0 1px 3px rgba(0,0,0,0.1), 0 2px 6px rgba(0,0,0,0.05)' },
      },
    });
    expect(css).toContain(
      "[data-theme='dark'] {\n  --shadow-sm: 0 1px 2px #000;\n  --shadow: 0 4px 8px #000;\n  --shadow-lg: 0 8px 16px #000;\n}",
    );
    expect(css).toContain(
      "[data-theme='light'] {\n  --shadow: 0 1px 3px rgba(0,0,0,0.1), 0 2px 6px rgba(0,0,0,0.05);\n}",
    );
    expect(css).not.toContain('--shadow-base');
    expect(css).not.toContain(':root {');
  });

  it('writes a shadow of none as a transparent zero shadow in both themes', () => {
    const css = emitSparseOverrideCss({
      shadow: { dark: { sm: 'none' }, light: { lg: ' None ' } },
    });
    expect(css).toContain(
      ":root:not([data-theme='light']),\n[data-theme='dark'] {\n  --shadow-sm: 0 0 #0000;\n}",
    );
    expect(css).toContain("[data-theme='light'] {\n  --shadow-lg: 0 0 #0000;\n}");
    expect(css).not.toMatch(/:\s*none/i);
  });

  it.each<[string, ShipItConfig, RegExp]>([
    ['a unitless radius', { radius: { md: '12' } }, /radius\.md/],
    ['a radius that closes the rule', { radius: { md: 'calc(1px);}' } }, /radius\.md/],
    [
      'a shadow containing ;',
      { shadow: { dark: { sm: '0 1px 2px #000; color: red' } } },
      /shadow\.dark\.sm/,
    ],
    [
      'a shadow list containing none',
      { shadow: { light: { lg: 'none, 0 1px #000' } } },
      /shadow\.light\.lg/,
    ],
    [
      'a heading font containing }',
      { typography: { fontFamily: { heading: 'Inter } body { color: red' } } },
      /typography\.fontFamily\.heading/,
    ],
    [
      'a font size containing /*',
      { typography: { fontSize: { body: '14px /* x */' } } },
      /typography\.fontSize\.body/,
    ],
    ['a colour containing ;', { color: { light: { panel: 'rgb(0;0;0)' } } }, /color\.panel/],
    ['a radius with an escaped bracket', { radius: { sm: 'calc(\\)' } }, /radius\.sm/],
    ['a colour with an escaped bracket', { color: { dark: { panel: 'rgb(\\)' } } }, /color\.panel/],
    [
      'a shadow with an escaped bracket',
      { shadow: { dark: { sm: '0 1px 2px rgb(\\)' } } },
      /shadow\.dark\.sm/,
    ],
    [
      'a font family with a line break in a quoted name',
      { typography: { fontFamily: { heading: '"Inter\n(", serif' } } },
      /typography\.fontFamily\.heading/,
    ],
  ])('throws, naming the key, on %s', (_label, cfg, keyPattern) => {
    expect(() => emitSparseOverrideCss(cfg)).toThrow(keyPattern);
  });

  it('rejects an unclosed quote with a message that names quotes', () => {
    const cfg = { typography: { fontFamily: { heading: '"Inter, serif' } } };
    expect(() => emitSparseOverrideCss(cfg)).toThrow(/typography\.fontFamily\.heading/);
    expect(() => emitSparseOverrideCss(cfg)).toThrow(/quotes must balance/);
  });

  it('says in the unsafe-value message that brackets balance and line breaks are not allowed', () => {
    const emit = () => emitSparseOverrideCss({ radius: { sm: 'calc(\\)' } });
    expect(emit).toThrow(/brackets and quotes must balance/);
    expect(emit).toThrow(/line break/);
    expect(emit).toThrow(/end with a backslash/);
  });

  describe('density', () => {
    it('writes a density override as its source variable on :root and nowhere else', () => {
      const { css, warnings } = buildSparseOverride({ density: { touch: { controlHMd: '48px' } } });
      expect(css).toContain(':root {\n  --density-touch-control-h-md: 48px;\n}');
      expect(css).not.toContain('--density-comfortable-');
      expect(css).not.toContain('data-density');
      expect(css).not.toContain('data-theme');
      expect(warnings).toEqual([]);
    });

    it('writes both modes when both are set', () => {
      const css = emitSparseOverrideCss({
        density: { comfortable: { controlHMd: '30px' }, touch: { controlHMd: '48px' } },
      });
      expect(css).toContain('--density-comfortable-control-h-md: 30px;');
      expect(css).toContain('--density-touch-control-h-md: 48px;');
    });

    it('warns for an unknown density token and writes no line for it', () => {
      const { css, warnings } = buildSparseOverride({
        density: { touch: { controlHXl: '60px' } },
      } as unknown as ShipItConfig);
      expect(warnings).toEqual(['Unknown density token "controlHXl" in density.touch is ignored.']);
      expect(css).not.toContain('control-h-xl');
    });

    it('warns for an unknown density mode and writes no line for it', () => {
      const { css, warnings } = buildSparseOverride({
        density: { compact: { controlHMd: '28px' } },
      } as unknown as ShipItConfig);
      expect(warnings).toEqual(['Unknown density "compact" is ignored.']);
      expect(css).not.toContain('--density-');
    });

    it('throws, naming the key, on a value that closes the declaration', () => {
      const cfg: ShipItConfig = { density: { touch: { controlHMd: '48px; color: red' } } };
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/density\.touch\.controlHMd/);
    });

    it('throws, naming the key, on a value that is not a length', () => {
      const cfg: ShipItConfig = { density: { touch: { controlHMd: 'big' } } };
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/density\.touch\.controlHMd/);
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/Invalid CSS length/);
    });

    it.each<[string, string]>([
      ['a comment opener', 'calc(1px /* )'],
      ['an escaped bracket', 'calc(\\)'],
      ['an unclosed bracket', 'calc((1px)'],
    ])(
      'throws the unsafe-value error, naming the key, on %s the length check accepts',
      (_label, value) => {
        const emit = () => emitSparseOverrideCss({ density: { touch: { controlHMd: value } } });
        expect(emit).toThrow(/^Unsafe CSS value for density\.touch\.controlHMd:/);
        expect(emit).not.toThrow(/Invalid CSS length/);
      },
    );

    it('accepts calc() and var() values', () => {
      const css = emitSparseOverrideCss({
        density: { touch: { controlHMd: 'calc(2rem + 4px)', fieldHSm: 'var(--touch-min)' } },
      });
      expect(css).toContain('--density-touch-control-h-md: calc(2rem + 4px);');
      expect(css).toContain('--density-touch-field-h-sm: var(--touch-min);');
    });

    it('accepts the number 0, which a JavaScript config can pass', () => {
      const css = emitSparseOverrideCss({
        density: { touch: { controlHMd: 0 } },
      } as unknown as ShipItConfig);
      expect(css).toContain('--density-touch-control-h-md: 0;');
    });

    it('throws, naming the key, on a number other than 0', () => {
      const cfg = { density: { touch: { controlHMd: 36 } } } as unknown as ShipItConfig;
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/density\.touch\.controlHMd/);
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/Invalid CSS length/);
    });

    it('throws, naming the key and the type, on an undefined value', () => {
      const cfg: ShipItConfig = { density: { touch: { controlHMd: undefined } } };
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/density\.touch\.controlHMd/);
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/undefined/);
    });

    it('throws, naming the key and the type, on an object whose text is a length', () => {
      const cfg = {
        density: { touch: { controlHMd: { toString: () => '6px' } } },
      } as unknown as ShipItConfig;
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/density\.touch\.controlHMd/);
      expect(() => emitSparseOverrideCss(cfg)).toThrow(/got object/);
    });
  });

  it('throws, naming the key, on an undefined radius', () => {
    const cfg: ShipItConfig = { radius: { md: undefined } };
    expect(() => emitSparseOverrideCss(cfg)).toThrow(/radius\.md/);
  });

  describe('echoed config text', () => {
    const forged = '\n✓ wrote /x/tokens.css';

    /** The message of the error `emit` throws. */
    const thrownMessage = (emit: () => unknown): string => {
      try {
        emit();
      } catch (error) {
        return (error as Error).message;
      }
      throw new Error('expected the call to throw');
    };

    it('escapes a line break in an unknown density mode', () => {
      const { warnings } = buildSparseOverride({
        density: { [`touch${forged}`]: { controlHMd: '48px' } },
      } as unknown as ShipItConfig);
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).not.toMatch(/\n/);
      expect(warnings[0]).toContain('"touch\\n✓ wrote /x/tokens.css"');
    });

    it('escapes a line separator and a C1 next-line control in an unknown density mode', () => {
      const { warnings } = buildSparseOverride({
        density: { 'touch\u2028a\u0085b': { controlHMd: '48px' } },
      } as unknown as ShipItConfig);
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).not.toContain('\u2028');
      expect(warnings[0]).not.toContain('\u0085');
      expect(warnings[0]).toContain('"touch\\u2028a\\u0085b"');
    });

    it('escapes a line break in a density value', () => {
      const message = thrownMessage(() =>
        emitSparseOverrideCss({ density: { touch: { controlHMd: `48px${forged}` } } }),
      );
      expect(message).toMatch(/^Unsafe CSS value for density\.touch\.controlHMd:/);
      expect(message).not.toMatch(/\n/);
      expect(message).toContain('"48px\\n✓ wrote /x/tokens.css"');
    });

    it('escapes a line break in an unknown top-level key', () => {
      const { warnings } = buildSparseOverride({
        [`radii${forged}`]: { md: '6px' },
      } as unknown as ShipItConfig);
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).not.toMatch(/\n/);
      expect(warnings[0]).toContain('"radii\\n✓ wrote /x/tokens.css"');
    });
  });

  describe('accent derivation', () => {
    it('derives the dark tints from an overridden accent', () => {
      const css = emitSparseOverrideCss({
        color: { dark: { accent: '#7c3aed', accentText: '#c4b5fd' } },
      });
      expect(css).toContain('--color-accent-dim: color-mix(in oklab, #7c3aed 12%, transparent);');
      expect(css).toContain('--color-accent-glow: color-mix(in oklab, #7c3aed 40%, transparent);');
      expect(css).toContain('--color-accent-soft: color-mix(in oklab, #7c3aed 16%, transparent);');
      expect(css).toContain('--color-accent-soft-text: #c4b5fd;');
    });

    it('derives the light tints at the light alphas', () => {
      const css = emitSparseOverrideCss({
        color: { light: { accent: '#5b21b6', accentText: '#4c1d95' } },
      });
      const light = css.slice(css.indexOf("[data-theme='light']"));
      expect(light).toContain('--color-accent-dim: color-mix(in oklab, #5b21b6 10%, transparent);');
      expect(light).toContain(
        '--color-accent-glow: color-mix(in oklab, #5b21b6 25%, transparent);',
      );
      expect(light).toContain(
        '--color-accent-soft: color-mix(in oklab, #5b21b6 14%, transparent);',
      );
      expect(light).toContain('--color-accent-soft-text: #4c1d95;');
    });

    it('keeps the tints the config sets', () => {
      const derived = withDerivedAccent('dark', {
        accent: '#7c3aed',
        accentDim: '#111111',
        accentSoftText: '#eeeeee',
        accentText: '#c4b5fd',
      });
      expect(derived.accentDim).toBe('#111111');
      expect(derived.accentSoftText).toBe('#eeeeee');
      expect(derived.accentGlow).toBe('color-mix(in oklab, #7c3aed 40%, transparent)');
    });

    it('derives nothing when the accent still follows --accent-h', () => {
      const overrides = { accent: 'oklch(0.7 0.15 var(--accent-h))' };
      expect(withDerivedAccent('light', overrides)).toEqual(overrides);
      const { css, warnings } = buildSparseOverride({ color: { dark: overrides } });
      expect(css).not.toContain('--color-accent-dim');
      expect(warnings).toEqual([]);
    });

    it('does not derive accentSoftText when accentText is not set', () => {
      expect(withDerivedAccent('dark', { accent: '#7c3aed' }).accentSoftText).toBeUndefined();
    });
  });

  describe('warnings', () => {
    it('warns, per theme, when the accent is overridden without accentText', () => {
      const { warnings } = buildSparseOverride({
        color: { dark: { accent: '#7c3aed' }, light: { accent: '#5b21b6' } },
      });
      expect(warnings).toEqual([
        'color.dark.accent is overridden but accentText is not: accent-coloured text keeps the default hue. Set accentText to a text-safe shade of your accent.',
        'color.light.accent is overridden but accentText is not: accent-coloured text keeps the default hue. Set accentText to a text-safe shade of your accent.',
      ]);
    });

    it('does not warn when accentText is set', () => {
      const { warnings } = buildSparseOverride({
        color: { dark: { accent: '#7c3aed', accentText: '#c4b5fd' } },
      });
      expect(warnings).toEqual([]);
    });

    it('warns, for that theme only, when ok is overridden without okText', () => {
      const { warnings } = buildSparseOverride({ color: { light: { ok: '#0a7d33' } } });
      expect(warnings).toEqual([
        'color.light.ok is overridden but okText is not: ok-coloured words keep the default colour. Set okText to a text-safe shade.',
      ]);
    });

    it('does not warn when ok and okText are set together', () => {
      const { warnings } = buildSparseOverride({
        color: { light: { ok: '#0a7d33', okText: '#065f26' } },
      });
      expect(warnings).toEqual([]);
    });

    it('warns, for that theme only, when err is overridden without errText', () => {
      const { warnings } = buildSparseOverride({ color: { light: { err: '#be123c' } } });
      expect(warnings).toEqual([
        'color.light.err is overridden but errText is not: err-coloured words keep the default colour. Set errText to a text-safe shade.',
      ]);
    });

    it('does not warn when err and errText are set together', () => {
      const { warnings } = buildSparseOverride({
        color: { light: { err: '#be123c', errText: '#9f1239' } },
      });
      expect(warnings).toEqual([]);
    });

    it('warns, naming the dark theme, when warn is overridden there without warnText', () => {
      const { warnings } = buildSparseOverride({ color: { dark: { warn: '#fb923c' } } });
      expect(warnings).toEqual([
        'color.dark.warn is overridden but warnText is not: warn-coloured words keep the default colour. Set warnText to a text-safe shade.',
      ]);
    });

    it('does not warn when info is overridden without infoText', () => {
      const { warnings } = buildSparseOverride({ color: { light: { info: '#2563eb' } } });
      expect(warnings).toEqual([]);
    });

    it('does not copy a status base colour into its text role', () => {
      const { css } = buildSparseOverride({ color: { light: { ok: '#0a7d33' } } });
      expect(css).toContain('--color-ok: #0a7d33;');
      expect(css).not.toContain('--color-ok-text');
    });

    it('warns for an unknown top-level key, naming it', () => {
      const { css, warnings } = buildSparseOverride({
        accentH: 280,
        radii: { md: '6px' },
      } as unknown as ShipItConfig);
      expect(css).toContain('--accent-h: 280;');
      expect(warnings).toHaveLength(1);
      expect(warnings[0]).toContain('"radii"');
    });
  });

  describe('config keys', () => {
    const breakout = 'x: red} body{display:none} :root{--y';

    it('throws on a colour key that is not a plain identifier, naming the key', () => {
      const overrides = { [breakout]: 'red' } as Record<string, string>;
      expect(() => emitSparseOverrideCss({ color: { dark: overrides } } as ShipItConfig)).toThrow(
        /color\.dark.*x: red\}/,
      );
      expect(() => emitSparseOverrideCss({ color: { light: overrides } } as ShipItConfig)).toThrow(
        /color\.light.*x: red\}/,
      );
    });

    it('throws on a radius key that is not a plain identifier, naming the key', () => {
      const radius = { [breakout]: '4px' } as ShipItConfig['radius'];
      expect(() => emitSparseOverrideCss({ radius })).toThrow(/radius.*x: red\}/);
    });

    it('throws on a typography key that is not a plain identifier, naming the key', () => {
      const fontFamily = { [breakout]: 'serif' } as Record<string, string>;
      expect(() => emitSparseOverrideCss({ typography: { fontFamily } } as ShipItConfig)).toThrow(
        /typography\.fontFamily.*x: red\}/,
      );
    });

    it('throws on a shadow key other than sm, base or lg', () => {
      const xl = { xl: '0 1px 2px #000' } as Record<string, string>;
      expect(() => emitSparseOverrideCss({ shadow: { dark: xl } } as ShipItConfig)).toThrow(
        /shadow\.dark.*xl/,
      );
      expect(() => emitSparseOverrideCss({ shadow: { light: xl } } as ShipItConfig)).toThrow(
        /shadow\.light.*xl/,
      );
    });

    it('throws on a shadow key that names an inherited property', () => {
      const dark = JSON.parse('{"constructor": "0 1px 2px #000"}') as Record<string, string>;
      expect(() => emitSparseOverrideCss({ shadow: { dark } } as ShipItConfig)).toThrow(
        /shadow\.dark.*constructor/,
      );
    });

    it('still emits a well-formed colour key the tokens do not define', () => {
      const dark = { tierGold: '#d4af37' } as Record<string, string>;
      const css = emitSparseOverrideCss({ color: { dark } } as ShipItConfig);
      expect(css).toContain('--color-tier-gold: #d4af37;');
    });
  });
});

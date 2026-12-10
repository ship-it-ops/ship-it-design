import { describe, expect, it } from 'vitest';

import type { ShipItConfig } from './config';
import { emitSparseOverrideCss } from './emit-sparse';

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
});

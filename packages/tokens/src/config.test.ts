import { describe, expect, expectTypeOf, it } from 'vitest';

import { defineConfig, type ShipItConfig } from './config';

describe('defineConfig', () => {
  it('returns the config unchanged at runtime', () => {
    const cfg = defineConfig({ accentH: 280 });
    expect(cfg).toEqual({ accentH: 280 });
  });

  it('accepts the full schema shape', () => {
    const cfg = defineConfig({
      accentH: 280,
      color: {
        dark: { panel: '#0d0f14' },
        light: { accent: 'oklch(0.42 0.14 280)' },
      },
      typography: {
        fontFamily: { sans: '"Söhne", system-ui, sans-serif' },
        fontSize: { body: '14px' },
        fontWeight: { semibold: 550 },
        lineHeight: { normal: 1.55 },
        tracking: { tight: '-0.4px' },
      },
      output: './app/styles/shipit-overrides.css',
    });
    expect(cfg.color?.dark?.panel).toBe('#0d0f14');
  });

  it('accepts radius, per-theme shadow and a heading font family', () => {
    const cfg = defineConfig({
      radius: { md: '6px', full: '9999px' },
      shadow: { dark: { sm: 'none', base: '0 2px 8px rgba(0,0,0,0.5)' }, light: { lg: 'none' } },
      typography: { fontFamily: { heading: '"Fraunces Variable", serif' } },
    });
    expect(cfg.radius?.md).toBe('6px');
    expect(cfg.shadow?.dark?.base).toBe('0 2px 8px rgba(0,0,0,0.5)');
    expect(cfg.shadow?.light?.lg).toBe('none');
    expect(cfg.typography?.fontFamily?.heading).toBe('"Fraunces Variable", serif');
  });

  it('accepts a density block per density', () => {
    const cfg = defineConfig({
      density: {
        comfortable: { controlHMd: '30px' },
        touch: { controlHMd: '48px', fieldRadius: 'var(--radius-md)' },
      },
    });
    expect(cfg.density?.comfortable?.controlHMd).toBe('30px');
    expect(cfg.density?.touch?.fieldRadius).toBe('var(--radius-md)');
    // @ts-expect-error — `controlHXl` is not a density token.
    defineConfig({ density: { touch: { controlHXl: '60px' } } });
  });

  it('accepts a line height for a type step beside the named line heights', () => {
    const cfg = defineConfig({
      typography: { lineHeight: { body: 1.6, bodySm: 1.5, tight: 1.1 } },
    });
    expect(cfg.typography?.lineHeight).toEqual({ body: 1.6, bodySm: 1.5, tight: 1.1 });
    // @ts-expect-error — `huge` is neither a type step nor a named line height.
    defineConfig({ typography: { lineHeight: { huge: 2 } } });
    // @ts-expect-error — the mobile steps take no line height.
    defineConfig({ typography: { lineHeight: { mBody: 1.6 } } });
  });

  it('types radius and shadow keys against their token enums', () => {
    expectTypeOf<NonNullable<ShipItConfig['radius']>>().toEqualTypeOf<
      Partial<Record<'xs' | 'sm' | 'md' | 'base' | 'lg' | 'xl' | 'full', string>>
    >();
    expectTypeOf<NonNullable<NonNullable<ShipItConfig['shadow']>['dark']>>().toEqualTypeOf<
      Partial<Record<'sm' | 'base' | 'lg', string>>
    >();
    // @ts-expect-error — `huge` is not a radius token.
    defineConfig({ radius: { huge: '40px' } });
  });

  it('types color keys against the semantic token enum', () => {
    expectTypeOf<NonNullable<NonNullable<ShipItConfig['color']>['dark']>>().toMatchTypeOf<
      Partial<Record<'bg' | 'panel' | 'accent', string>>
    >();
  });
});

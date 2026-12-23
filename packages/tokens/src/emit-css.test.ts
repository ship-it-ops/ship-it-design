import { describe, expect, it } from 'vitest';

import { block, blockNoPrefix, buildTokenCss, kebab } from './emit-css';

describe('emit-css (extracted module)', () => {
  it('exports kebab', () => {
    expect(kebab('borderStrong')).toBe('border-strong');
  });

  it('exports block', () => {
    expect(block('color', { textMuted: '#8a8a94' })).toBe('  --color-text-muted: #8a8a94;');
  });

  it('exports blockNoPrefix', () => {
    expect(blockNoPrefix({ rowH: '56px' })).toBe('  --row-h: 56px;');
  });

  it('exports buildTokenCss that emits the full token set', () => {
    const css = buildTokenCss();
    expect(css).toContain(':root {');
    expect(css).toContain('--color-bg:');
    expect(css).toContain("[data-theme='light']");
  });

  it('emits the blocks in order: invariant :root, dark, light, reduced motion', () => {
    const css = buildTokenCss();
    const rootIdx = css.indexOf(':root {');
    const darkIdx = css.indexOf(":root,\n[data-theme='dark'] {");
    const lightIdx = css.indexOf("[data-theme='light'] {");
    const motionIdx = css.indexOf('@media (prefers-reduced-motion: reduce)');
    expect(rootIdx).toBeGreaterThan(-1);
    expect(rootIdx).toBeLessThan(darkIdx);
    expect(darkIdx).toBeLessThan(lightIdx);
    expect(lightIdx).toBeLessThan(motionIdx);
  });

  it('puts colours, shadows and the inset highlight only in the dark block', () => {
    const css = buildTokenCss();
    const darkStart = css.indexOf(":root,\n[data-theme='dark'] {");
    const invariant = css.slice(css.indexOf(':root {'), darkStart);
    expect(invariant).toContain('--accent-h:');
    expect(invariant).toContain('--radius-md:');
    expect(invariant).not.toContain('--color-');
    expect(invariant).not.toContain('--shadow');
    expect(invariant).not.toContain('--elevation-inset-highlight');

    const dark = css.slice(darkStart, css.indexOf("[data-theme='light'] {"));
    expect(dark).toContain('--color-bg:');
    expect(dark).toContain('--shadow:');
    expect(dark).toContain('--elevation-inset-highlight:');
    expect(dark).not.toContain('--radius-');
  });
});

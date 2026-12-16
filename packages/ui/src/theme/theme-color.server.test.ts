// @vitest-environment node
import { describe, expect, it } from 'vitest';

import * as themeEntry from '../theme';

import { syncThemeColor } from './theme-color';

const HUB = Symbol.for('@ship-it-ui/theme-controller');

describe('syncThemeColor without a browser', () => {
  it('runs where there is no window and no document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('is exported by the @ship-it-ui/ui/theme entry', () => {
    expect(themeEntry.syncThemeColor).toBe(syncThemeColor);
  });

  it('returns a function that does nothing, and registers nothing', () => {
    const stop = syncThemeColor({ light: '#ffffff', dark: '#000000' });
    expect(typeof stop).toBe('function');
    expect(() => stop()).not.toThrow();
    expect((globalThis as unknown as Record<symbol, unknown>)[HUB]).toBeUndefined();
  });

  it('still throws a TypeError for a colour that is not a non-empty string', () => {
    expect(() => syncThemeColor({ light: '', dark: '#000000' })).toThrow(TypeError);
  });
});

// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  createThemeController,
  getServerThemeSnapshot,
  getThemeController,
  getThemeStoreSnapshot,
  subscribeThemeStore,
} from './controller';
import { themeScript } from './script';
import type { ThemeControllerOptions } from './types';

const HUB = Symbol.for('@ship-it-ui/theme-controller');

describe('the theme controller without a browser', () => {
  it('runs where there is no window and no document', () => {
    expect(typeof window).toBe('undefined');
    expect(typeof document).toBe('undefined');
  });

  it('imports without touching a browser global', async () => {
    await expect(import('./controller')).resolves.toHaveProperty('createThemeController');
  });

  it('throws a TypeError for a bad option', () => {
    expect(() => createThemeController({ storageKey: 42 as never })).toThrow(TypeError);
    expect(() =>
      createThemeController({ storage: 'session' } as unknown as ThemeControllerOptions),
    ).toThrow(TypeError);
  });

  it('returns an inert controller whose methods throw nothing', () => {
    const controller = createThemeController();
    expect(controller.options).toEqual({
      storage: 'local',
      storageKey: 'ship-it-theme',
      defaultMode: 'dark',
    });
    expect(() => controller.start()).not.toThrow();
    expect(() => controller.setMode('light')).not.toThrow();
    expect(() => controller.stop()).not.toThrow();
    const unsubscribe = controller.subscribe(() => {});
    expect(() => unsubscribe()).not.toThrow();
    expect(controller.getMode()).toBeUndefined();
    expect(controller.getResolved()).toBeUndefined();
    expect(controller.getSnapshot()).toEqual({ mode: undefined, resolved: undefined });
    expect(() => controller.destroy()).not.toThrow();
  });

  it('registers nothing', () => {
    const first = createThemeController();
    expect(getThemeController()).toBeUndefined();
    expect(createThemeController()).not.toBe(first);
    expect((globalThis as unknown as Record<symbol, unknown>)[HUB]).toBeUndefined();
  });

  it('holds undefined values in every snapshot', () => {
    const empty = { mode: undefined, resolved: undefined };
    createThemeController().start();
    expect(getThemeStoreSnapshot()).toEqual(empty);
    expect(getServerThemeSnapshot()).toEqual(empty);
    const unsubscribe = subscribeThemeStore(() => {});
    expect(() => unsubscribe()).not.toThrow();
    expect((globalThis as unknown as Record<symbol, unknown>)[HUB]).toBeUndefined();
  });

  it('builds the script', () => {
    expect(typeof themeScript()).toBe('string');
  });
});

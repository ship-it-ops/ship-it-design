import { afterEach, describe, expect, it } from 'vitest';

import { createThemeController, getThemeController } from './controller';
import { DEFAULT_THEME_OPTIONS, SCRIPT_OPTIONS_GLOBAL, THEME_ATTRIBUTE } from './rules';
import { syncThemeColor } from './theme-color';

const KEY = DEFAULT_THEME_OPTIONS.storageKey;
const COLORS = { light: '#ffffff', dark: '#0b0d12' } as const;
const html = document.documentElement;

/** Functions that stop what a test followed, called before the controller is destroyed. */
let stops: Array<() => void> = [];

afterEach(() => {
  for (const stop of stops) stop();
  stops = [];
  getThemeController()?.destroy();
  localStorage.clear();
  html.removeAttribute(THEME_ATTRIBUTE);
  delete (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
  for (const meta of themeColorTags()) meta.remove();
});

/** Calls `syncThemeColor`, and stops following after the test. */
function follow(colors: { light: string; dark: string } = COLORS): () => void {
  const stop = syncThemeColor(colors);
  stops.push(stop);
  return stop;
}

function themeColorTags(): HTMLMetaElement[] {
  return [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
}

/** The content of the page's one theme-color tag; fails when there is not exactly one. */
function themeColor(): string | null {
  const tags = themeColorTags();
  expect(tags).toHaveLength(1);
  return tags[0]!.getAttribute('content');
}

/** Lets a `MutationObserver` callback run. */
function flushObservers(): Promise<void> {
  return Promise.resolve();
}

describe('syncThemeColor', () => {
  it('with a controller started before it, creates the tag in <head> with the colour at once', () => {
    localStorage.setItem(KEY, 'light');
    createThemeController().start();
    follow();
    expect(themeColor()).toBe(COLORS.light);
    expect(themeColorTags()[0]!.parentElement).toBe(document.head);
  });

  it('with a controller made and started after it, sets nothing until start(), then the colour', () => {
    follow();
    expect(themeColorTags()).toHaveLength(0);
    const controller = createThemeController();
    expect(themeColorTags()).toHaveLength(0);
    controller.start();
    expect(themeColor()).toBe(COLORS.dark);
  });

  it('follows each change: setMode, an outside change of data-theme, and another tab', async () => {
    const controller = createThemeController();
    controller.start();
    follow();
    expect(themeColor()).toBe(COLORS.dark);
    controller.setMode('light');
    expect(themeColor()).toBe(COLORS.light);
    html.setAttribute(THEME_ATTRIBUTE, 'dark');
    await flushObservers();
    expect(themeColor()).toBe(COLORS.dark);
    localStorage.setItem(KEY, 'light');
    window.dispatchEvent(new StorageEvent('storage', { key: KEY, newValue: 'light' }));
    expect(themeColor()).toBe(COLORS.light);
  });

  it('stops following once the returned function is called, and leaves the tag as it is', () => {
    const controller = createThemeController();
    controller.start();
    const stop = follow();
    controller.setMode('light');
    expect(themeColor()).toBe(COLORS.light);
    stop();
    controller.setMode('dark');
    expect(themeColor()).toBe(COLORS.light);
    expect(() => stop()).not.toThrow();
  });

  it('reuses a theme-color tag already in the page, and leaves it alone until there is a theme', () => {
    const existing = document.createElement('meta');
    existing.name = 'theme-color';
    existing.content = '#123456';
    document.head.append(existing);
    follow();
    expect(themeColor()).toBe('#123456');
    const controller = createThemeController();
    controller.start();
    expect(themeColor()).toBe(COLORS.dark);
    expect(themeColorTags()[0]).toBe(existing);
  });

  it('creates one tag only, over many changes and a second call', () => {
    const controller = createThemeController();
    follow();
    controller.start();
    controller.setMode('light');
    controller.setMode('system');
    controller.setMode('dark');
    follow({ light: '#eeeeee', dark: '#111111' });
    controller.setMode('light');
    expect(themeColorTags()).toHaveLength(1);
    expect(themeColor()).toBe('#eeeeee');
  });

  it('creates the tag again when it was removed from the page', () => {
    const controller = createThemeController();
    controller.start();
    follow();
    for (const meta of themeColorTags()) meta.remove();
    controller.setMode('light');
    expect(themeColor()).toBe(COLORS.light);
  });

  it.each<[string, unknown, string]>([
    ['an empty light', { light: '', dark: '#000000' }, 'color light:'],
    ['an empty dark', { light: '#ffffff', dark: '' }, 'color dark:'],
    ['a light that is a number', { light: 42, dark: '#000000' }, 'color light:'],
    ['a missing dark', { light: '#ffffff' }, 'color dark:'],
    ['no colours', undefined, 'colors:'],
    ['null', null, 'colors:'],
    ['a string', '#ffffff', 'colors:'],
  ])(
    'throws a TypeError naming what is wrong for %s, and follows nothing',
    (_label, colors, name) => {
      const controller = createThemeController();
      controller.start();
      let error: unknown;
      try {
        stops.push(syncThemeColor(colors as { light: string; dark: string }));
      } catch (caught) {
        error = caught;
      }
      expect(error).toBeInstanceOf(TypeError);
      expect((error as Error).message).toContain(name);
      controller.setMode('light');
      expect(themeColorTags()).toHaveLength(0);
    },
  );
});

import { afterEach, describe, expect, it, vi } from 'vitest';

import * as themeEntry from '../theme';

import {
  DEFAULT_THEME_OPTIONS,
  DEFAULT_THEME_STORAGE_KEY,
  PREFERS_DARK_QUERY,
  SCRIPT_OPTIONS_GLOBAL,
  THEME_ATTRIBUTE,
  THEME_COOKIE_ATTRIBUTES,
  THEME_COOKIE_MAX_AGE,
  isDevelopment,
  parseThemeMode,
  readCookieValue,
  resolveTheme,
  resolveThemeOptions,
  themeOptionsEqual,
} from './rules';
import type { Theme, ThemeControllerOptions, ThemeMode } from './types';

/** Calls `resolveThemeOptions` with a value the types would refuse, as plain JavaScript could. */
const resolveUntyped = (options: Record<string, unknown>) =>
  resolveThemeOptions(options as ThemeControllerOptions);

/** The error `resolveThemeOptions` throws for these options. */
function errorFor(options: Record<string, unknown>): unknown {
  try {
    resolveUntyped(options);
  } catch (error) {
    return error;
  }
  throw new Error(`expected ${JSON.stringify(options)} to be rejected`);
}

describe('constants', () => {
  it('names the attribute, the media query, the cookie attributes and the global', () => {
    expect(THEME_ATTRIBUTE).toBe('data-theme');
    expect(PREFERS_DARK_QUERY).toBe('(prefers-color-scheme: dark)');
    expect(THEME_COOKIE_ATTRIBUTES).toBe('path=/; max-age=31536000; samesite=lax');
    expect(SCRIPT_OPTIONS_GLOBAL).toBe('__shipItThemeScript');
  });

  it('defaults to localStorage under ship-it-theme in dark mode, and cannot be changed', () => {
    expect(DEFAULT_THEME_OPTIONS).toEqual({
      storage: 'local',
      storageKey: 'ship-it-theme',
      defaultMode: 'dark',
    });
    expect(Object.isFrozen(DEFAULT_THEME_OPTIONS)).toBe(true);
  });

  it('names the default key once, and the default options use it', () => {
    expect(DEFAULT_THEME_STORAGE_KEY).toBe('ship-it-theme');
    expect(DEFAULT_THEME_OPTIONS.storageKey).toBe(DEFAULT_THEME_STORAGE_KEY);
  });

  it('keeps the cookie a year, and writes that lifetime into its attributes', () => {
    expect(THEME_COOKIE_MAX_AGE).toBe(60 * 60 * 24 * 365);
    expect(THEME_COOKIE_ATTRIBUTES).toContain(`max-age=${THEME_COOKIE_MAX_AGE};`);
  });
});

/*
 * `@ship-it-ui/next` builds its cookie helpers from these, so the name, the attributes and the
 * reading of a stored mode exist once. Each must be the rule the script and the controller use.
 */
describe('the @ship-it-ui/ui/theme entry', () => {
  it('exports the cookie name, lifetime and attributes, and the two readers', () => {
    expect(themeEntry.DEFAULT_THEME_STORAGE_KEY).toBe(DEFAULT_THEME_STORAGE_KEY);
    expect(themeEntry.THEME_COOKIE_MAX_AGE).toBe(THEME_COOKIE_MAX_AGE);
    expect(themeEntry.THEME_COOKIE_ATTRIBUTES).toBe(THEME_COOKIE_ATTRIBUTES);
    expect(themeEntry.parseThemeMode).toBe(parseThemeMode);
    expect(themeEntry.readCookieValue).toBe(readCookieValue);
  });

  it('keeps the rest of the rules internal', () => {
    expect(Object.keys(themeEntry).sort()).toEqual([
      'DEFAULT_THEME_STORAGE_KEY',
      'THEME_COOKIE_ATTRIBUTES',
      'THEME_COOKIE_MAX_AGE',
      'createThemeController',
      'getThemeController',
      'parseThemeMode',
      'readCookieValue',
      'syncThemeColor',
      'themeScript',
    ]);
  });
});

describe('parseThemeMode', () => {
  it.each(['light', 'dark', 'system'] as const)('accepts %s', (mode) => {
    expect(parseThemeMode(mode)).toBe(mode);
  });

  it.each([
    ['an unknown name', 'blue'],
    ['another case', 'Light'],
    ['surrounding space', ' dark'],
    ['an empty string', ''],
    ['null', null],
    ['undefined', undefined],
    ['a number', 1],
    ['an object', { toString: () => 'dark' }],
    ['an array', ['dark']],
  ])('rejects %s', (_label, value) => {
    expect(parseThemeMode(value)).toBeUndefined();
  });
});

describe('resolveTheme', () => {
  it.each<[ThemeMode, boolean | undefined, Theme]>([
    ['light', true, 'light'],
    ['light', false, 'light'],
    ['light', undefined, 'light'],
    ['dark', true, 'dark'],
    ['dark', false, 'dark'],
    ['dark', undefined, 'dark'],
    ['system', true, 'dark'],
    ['system', false, 'light'],
    ['system', undefined, 'dark'],
  ])('resolves %s with prefersDark %s to %s', (mode, prefersDark, expected) => {
    expect(resolveTheme(mode, prefersDark)).toBe(expected);
  });
});

describe('resolveThemeOptions', () => {
  it.each([
    ['no options', undefined],
    ['an empty object', {}],
    [
      'every option undefined',
      { storage: undefined, storageKey: undefined, defaultMode: undefined },
    ],
  ])('fills in every default for %s', (_label, options) => {
    expect(resolveThemeOptions(options)).toEqual(DEFAULT_THEME_OPTIONS);
  });

  it('keeps the options it is given and fills in only the missing ones', () => {
    expect(resolveThemeOptions({ storage: 'cookie' })).toEqual({
      storage: 'cookie',
      storageKey: 'ship-it-theme',
      defaultMode: 'dark',
    });
    expect(
      resolveThemeOptions({ storage: 'local', storageKey: 'app.theme:v1', defaultMode: 'system' }),
    ).toEqual({ storage: 'local', storageKey: 'app.theme:v1', defaultMode: 'system' });
  });

  it('returns a new frozen object holding only the three options, in a fixed order', () => {
    const given = { defaultMode: 'light', storageKey: 'theme', storage: 'cookie', extra: 1 };
    const resolved = resolveUntyped(given);
    expect(resolved).not.toBe(given);
    expect(Object.isFrozen(resolved)).toBe(true);
    expect(Object.keys(resolved)).toEqual(['storage', 'storageKey', 'defaultMode']);
  });

  it('rejects an unknown storage with a TypeError naming the option', () => {
    for (const storage of ['session', 'Local', '', null, 1]) {
      const error = errorFor({ storage });
      expect(error).toBeInstanceOf(TypeError);
      expect((error as TypeError).message).toContain('storage');
    }
  });

  it('rejects an unknown defaultMode with a TypeError naming the option', () => {
    for (const defaultMode of ['blue', 'Dark', '', null, 0]) {
      const error = errorFor({ defaultMode });
      expect(error).toBeInstanceOf(TypeError);
      expect((error as TypeError).message).toContain('defaultMode');
    }
  });

  it.each([
    ['an empty string', ''],
    ['a closing script tag', 'a</script>'],
    ['a space', 'a b'],
    ['101 characters', 'k'.repeat(101)],
    ['a semicolon', 'a;b'],
    ['an equals sign', 'a=b'],
    ['an object with a toString', { toString: () => 'ok' }],
    ['an array', ['ok']],
    ['a number', 42],
    ['null', null],
  ])('rejects a storageKey that is %s with a TypeError naming the option', (_label, storageKey) => {
    const error = errorFor({ storageKey });
    expect(error).toBeInstanceOf(TypeError);
    expect((error as TypeError).message).toContain('storageKey');
  });

  it.each([
    '__Host-x',
    '__secure-x',
    '__HOST-theme',
    '__Secure-theme',
    '__Http-x',
    '__http-theme',
    '__HTTP-x',
    '__Host-Http-x',
  ])('rejects the storageKey %s and says the cookie is written without Secure', (storageKey) => {
    for (const storage of ['local', 'cookie']) {
      const error = errorFor({ storage, storageKey });
      expect(error).toBeInstanceOf(TypeError);
      expect((error as TypeError).message).toContain('storageKey');
      expect((error as TypeError).message).toContain('without Secure');
      expect((error as TypeError).message).toContain('__Http-');
    }
  });

  it.each([
    'ship-it-theme',
    'theme',
    'app.theme:v1',
    'A_1',
    '_Host-x',
    '_Http-x',
    'Http-x',
    'k'.repeat(100),
  ])('accepts the storageKey %s', (storageKey) => {
    expect(resolveThemeOptions({ storageKey }).storageKey).toBe(storageKey);
  });
});

describe('themeOptionsEqual', () => {
  const base = resolveThemeOptions();

  it('is true for two resolved objects with the same values', () => {
    expect(themeOptionsEqual(base, resolveThemeOptions({ storageKey: 'ship-it-theme' }))).toBe(
      true,
    );
  });

  it.each([
    ['storage', { storage: 'cookie' }],
    ['storageKey', { storageKey: 'theme' }],
    ['defaultMode', { defaultMode: 'system' }],
  ] as const)('is false when %s differs', (_label, change) => {
    expect(themeOptionsEqual(base, resolveThemeOptions(change))).toBe(false);
    expect(themeOptionsEqual(resolveThemeOptions(change), base)).toBe(false);
  });
});

describe('readCookieValue', () => {
  it('reads the value of the named cookie', () => {
    expect(readCookieValue('theme=light', 'theme')).toBe('light');
  });

  it('returns the first match', () => {
    expect(readCookieValue('theme=light; theme=dark', 'theme')).toBe('light');
  });

  it('skips leading white space before each name', () => {
    expect(readCookieValue('a=1;   theme=dark', 'theme')).toBe('dark');
    expect(readCookieValue('a=1;\ttheme=system', 'theme')).toBe('system');
  });

  it('does not match a name that only begins with the name asked for', () => {
    expect(readCookieValue('theme-x=dark; theme=light', 'theme')).toBe('light');
    expect(readCookieValue('theme-x=dark', 'theme')).toBeUndefined();
    expect(readCookieValue('theme=light', 'theme-x')).toBeUndefined();
  });

  it('does not match a name that only ends with the name asked for', () => {
    expect(readCookieValue('my-theme=dark', 'theme')).toBeUndefined();
  });

  it('reads the name literally, not as a pattern', () => {
    expect(readCookieValue('appXtheme:v1=dark', 'app.theme:v1')).toBeUndefined();
    expect(readCookieValue('appXtheme:v1=dark; app.theme:v1=light', 'app.theme:v1')).toBe('light');
  });

  it('returns an empty value as an empty string', () => {
    expect(readCookieValue('theme=', 'theme')).toBe('');
  });

  it('returns undefined when the cookie is absent', () => {
    expect(readCookieValue('', 'theme')).toBeUndefined();
    expect(readCookieValue('other=1; another=2', 'theme')).toBeUndefined();
  });
});

describe('isDevelopment', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('is true outside production', () => {
    vi.stubEnv('NODE_ENV', 'development');
    expect(isDevelopment()).toBe(true);
  });

  it('is false in production', () => {
    vi.stubEnv('NODE_ENV', 'production');
    expect(isDevelopment()).toBe(false);
  });

  it('is false, and does not throw, on a page with no process', () => {
    let result: boolean | undefined;
    vi.stubGlobal('process', undefined);
    try {
      result = isDevelopment();
    } finally {
      vi.unstubAllGlobals();
    }
    expect(result).toBe(false);
  });
});

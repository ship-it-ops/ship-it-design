import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  DEFAULT_THEME_STORAGE_KEY,
  THEME_COOKIE_ATTRIBUTES,
  THEME_COOKIE_MAX_AGE as UI_THEME_COOKIE_MAX_AGE,
  createThemeController,
  getThemeController,
} from '@ship-it-ui/ui/theme';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  getThemeFromCookies,
  parseThemeCookie,
  readThemeCookie,
  THEME_COOKIE_MAX_AGE,
  THEME_COOKIE_NAME,
  writeThemeCookie,
} from './theme-cookie';

const srcDir = dirname(fileURLToPath(import.meta.url));

/** Every `.ts` and `.tsx` file of the package's source, tests and test set-up left out. */
function sourceFiles(): string[] {
  return readdirSync(srcDir, { recursive: true, encoding: 'utf8' })
    .filter((name) => /\.tsx?$/.test(name) && !/\.test\.tsx?$/.test(name))
    .filter((name) => !name.startsWith('test'))
    .sort();
}

/** Records every string assigned to `document.cookie`, and still stores it. */
function recordCookieWrites(): string[] {
  const writes: string[] = [];
  const descriptor = Object.getOwnPropertyDescriptor(Document.prototype, 'cookie')!;
  vi.spyOn(document, 'cookie', 'set').mockImplementation((value: string) => {
    writes.push(value);
    descriptor.set!.call(document, value);
  });
  return writes;
}

afterEach(() => {
  vi.restoreAllMocks();
  getThemeController()?.destroy();
  document.cookie = `${THEME_COOKIE_NAME}=; path=/; max-age=0`;
  document.documentElement.removeAttribute('data-theme');
});

describe('one source for the cookie', () => {
  it('takes the name and the lifetime from the theme controller', () => {
    expect(THEME_COOKIE_NAME).toBe(DEFAULT_THEME_STORAGE_KEY);
    expect(THEME_COOKIE_MAX_AGE).toBe(UI_THEME_COOKIE_MAX_AGE);
  });

  it('keeps the values existing apps have stored and read', () => {
    expect(THEME_COOKIE_NAME).toBe('ship-it-theme');
    expect(THEME_COOKIE_MAX_AGE).toBe(60 * 60 * 24 * 365);
  });

  it('finds the source files it checks', () => {
    expect(sourceFiles()).toEqual(
      expect.arrayContaining(['ThemeBootstrap.tsx', 'ThemeToggle.tsx', 'theme-cookie.ts']),
    );
    expect(sourceFiles().some((name) => name.includes('.test.'))).toBe(false);
  });

  // A second copy of the name or the attributes is how this package's cookie and the
  // controller's drifted apart before. The check reads comments too, so prose cannot keep a
  // stale copy either: a comment names the constant instead.
  it.each([
    ['the cookie name', 'ship-it-theme'],
    ['the max-age attribute', 'max-age'],
    ['the samesite attribute', 'samesite'],
  ])('writes %s in no source file', (_label, text) => {
    const offenders = sourceFiles().filter((name) =>
      readFileSync(join(srcDir, name), 'utf8').toLowerCase().includes(text),
    );
    expect(offenders).toEqual([]);
  });
});

describe('parseThemeCookie', () => {
  it('returns the literal theme for known values', () => {
    expect(parseThemeCookie('dark')).toBe('dark');
    expect(parseThemeCookie('light')).toBe('light');
  });

  it('returns undefined for unknown or missing values', () => {
    expect(parseThemeCookie(undefined)).toBeUndefined();
    expect(parseThemeCookie(null)).toBeUndefined();
    expect(parseThemeCookie('blue')).toBeUndefined();
    expect(parseThemeCookie('')).toBeUndefined();
    expect(parseThemeCookie('Light')).toBeUndefined();
    expect(parseThemeCookie(' dark')).toBeUndefined();
  });

  // The server cannot know the reader's system theme, so it has no theme to render.
  it('returns undefined for a stored system', () => {
    expect(parseThemeCookie('system')).toBeUndefined();
  });
});

describe('getThemeFromCookies', () => {
  it('reads the value via the App Router cookies() shape', () => {
    const store = { get: vi.fn().mockReturnValue({ value: 'light' }) };
    expect(getThemeFromCookies(store)).toBe('light');
    expect(store.get).toHaveBeenCalledWith(THEME_COOKIE_NAME);
  });

  it('returns undefined when the cookie is missing', () => {
    expect(getThemeFromCookies({ get: () => undefined })).toBeUndefined();
  });

  it('returns undefined for a stored system, as for no cookie', () => {
    expect(getThemeFromCookies({ get: () => ({ value: 'system' }) })).toBeUndefined();
  });
});

describe('writeThemeCookie / readThemeCookie', () => {
  it('writes and reads the cookie in the browser', () => {
    writeThemeCookie('light');
    expect(document.cookie).toContain(`${THEME_COOKIE_NAME}=light`);
    expect(readThemeCookie()).toBe('light');
  });

  it('writes the cookie with the attributes the theme controller writes', () => {
    const writes = recordCookieWrites();
    writeThemeCookie('dark');
    expect(writes).toEqual([`${THEME_COOKIE_NAME}=dark; ${THEME_COOKIE_ATTRIBUTES}`]);
    // The text apps on earlier releases have stored: a release may not change it unannounced.
    expect(writes).toEqual(['ship-it-theme=dark; path=/; max-age=31536000; samesite=lax']);
  });

  it('writes the very text a cookie controller writes for the same theme', () => {
    const writes = recordCookieWrites();
    createThemeController({ storage: 'cookie' }).setMode('light');
    writeThemeCookie('light');
    expect(writes).toHaveLength(2);
    expect(writes[1]).toBe(writes[0]);
  });

  it('reads what a cookie controller stored', () => {
    createThemeController({ storage: 'cookie' }).setMode('light');
    expect(readThemeCookie()).toBe('light');
  });

  it('reads a stored system as undefined', () => {
    createThemeController({ storage: 'cookie' }).setMode('system');
    expect(document.cookie).toContain(`${THEME_COOKIE_NAME}=system`);
    expect(readThemeCookie()).toBeUndefined();
  });

  it('reads the cookie it is named, not one whose name begins or ends the same', () => {
    document.cookie = `${THEME_COOKIE_NAME}-x=light; path=/`;
    document.cookie = `x${THEME_COOKIE_NAME}=light; path=/`;
    expect(readThemeCookie()).toBeUndefined();
    document.cookie = `${THEME_COOKIE_NAME}-x=; path=/; max-age=0`;
    document.cookie = `x${THEME_COOKIE_NAME}=; path=/; max-age=0`;
  });

  it('reads undefined when there is no cookie', () => {
    expect(readThemeCookie()).toBeUndefined();
  });
});

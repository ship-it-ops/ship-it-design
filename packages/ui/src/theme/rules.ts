/**
 * The theme rules, shared by the pre-paint script and the controller. Pure: no DOM and no
 * browser global, so Node can import this file.
 */
import type { Theme, ThemeControllerOptions, ThemeMode } from './types';

/** The attribute on `<html>` that holds the theme. */
export const THEME_ATTRIBUTE = 'data-theme';

/** The media query a `system` mode follows. */
export const PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)';

/**
 * The `storageKey` used when none is given: the localStorage key, or the cookie's name. A
 * server that reads the theme cookie looks it up under this name unless the app passes another.
 */
export const DEFAULT_THEME_STORAGE_KEY = 'ship-it-theme';

/** How long the theme cookie is kept, in seconds: one year. The choice is not sensitive. */
export const THEME_COOKIE_MAX_AGE = 31536000;

/**
 * The attributes the theme cookie is written with: the whole site, kept for
 * `THEME_COOKIE_MAX_AGE`, `SameSite=Lax`. Code that writes the cookie itself (a server action,
 * `@ship-it-ui/next`) appends this text to `name=mode; `, so its cookie replaces the
 * controller's instead of sitting beside it.
 */
export const THEME_COOKIE_ATTRIBUTES = `path=/; max-age=${THEME_COOKIE_MAX_AGE}; samesite=lax`;

/** The `window` property where the pre-paint script records the options it was built with. */
export const SCRIPT_OPTIONS_GLOBAL = '__shipItThemeScript';

/** The options used for any option left out. */
export const DEFAULT_THEME_OPTIONS: Readonly<Required<ThemeControllerOptions>> = Object.freeze({
  storage: 'local',
  storageKey: DEFAULT_THEME_STORAGE_KEY,
  defaultMode: 'dark',
});

const STORAGE_KEY_PATTERN = /^[A-Za-z0-9_.:-]{1,100}$/;
/**
 * Cookie name prefixes browsers keep only for a cookie set with `Secure`; `__Http-` also
 * needs a server to set it, with `HttpOnly`. The theme cookie is neither.
 */
const SECURE_COOKIE_PREFIX = /^__(?:host|secure|http)-/i;

/**
 * `value` if it is exactly `'light'`, `'dark'` or `'system'`, otherwise `undefined`. Use it on
 * a stored value before trusting it: the script and the controller do, and fall back to
 * `defaultMode` on `undefined`.
 */
export function parseThemeMode(value: unknown): ThemeMode | undefined {
  return value === 'light' || value === 'dark' || value === 'system' ? value : undefined;
}

/**
 * The theme a mode shows. `system` shows light only when the page is known not to prefer
 * dark; with no answer (`undefined`, as where there is no `matchMedia`) it shows dark, the
 * tokens' default.
 */
export function resolveTheme(mode: ThemeMode, prefersDark: boolean | undefined): Theme {
  if (mode !== 'system') return mode;
  return prefersDark === false ? 'light' : 'dark';
}

/** A short description of a rejected value, for an error message. */
function describeValue(value: unknown): string {
  if (typeof value === 'string') return JSON.stringify(value);
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'an array';
  return `a value of type ${typeof value}`;
}

function invalidOption(
  name: keyof ThemeControllerOptions,
  rule: string,
  value: unknown,
): TypeError {
  return new TypeError(`Invalid theme option ${name}: ${rule}; received ${describeValue(value)}.`);
}

/**
 * The options with every default filled in, as a new frozen object. An option given as
 * `undefined` takes its default. Throws a `TypeError` naming the option when one is not
 * valid.
 */
export function resolveThemeOptions(
  options: ThemeControllerOptions = {},
): Readonly<Required<ThemeControllerOptions>> {
  const { storage, storageKey, defaultMode } = options;

  const resolvedStorage = storage === undefined ? DEFAULT_THEME_OPTIONS.storage : storage;
  if (resolvedStorage !== 'local' && resolvedStorage !== 'cookie') {
    throw invalidOption('storage', "expected 'local' or 'cookie'", storage);
  }

  const resolvedKey = storageKey === undefined ? DEFAULT_THEME_OPTIONS.storageKey : storageKey;
  if (typeof resolvedKey !== 'string') {
    throw invalidOption('storageKey', 'expected a string', storageKey);
  }
  if (!STORAGE_KEY_PATTERN.test(resolvedKey)) {
    throw invalidOption(
      'storageKey',
      "expected 1 to 100 letters, digits, '_', '.', ':' or '-'",
      storageKey,
    );
  }
  if (SECURE_COOKIE_PREFIX.test(resolvedKey)) {
    throw invalidOption(
      'storageKey',
      'it may not start with __Host-, __Secure- or __Http-, because the theme cookie is written from script without Secure and browsers would drop it',
      storageKey,
    );
  }

  const resolvedMode = defaultMode === undefined ? DEFAULT_THEME_OPTIONS.defaultMode : defaultMode;
  if (parseThemeMode(resolvedMode) === undefined) {
    throw invalidOption('defaultMode', "expected 'light', 'dark' or 'system'", defaultMode);
  }

  return Object.freeze({
    storage: resolvedStorage,
    storageKey: resolvedKey,
    defaultMode: resolvedMode,
  });
}

/** Whether two resolved option objects hold the same values. */
export function themeOptionsEqual(
  a: Readonly<Required<ThemeControllerOptions>>,
  b: Readonly<Required<ThemeControllerOptions>>,
): boolean {
  return (
    a.storage === b.storage && a.storageKey === b.storageKey && a.defaultMode === b.defaultMode
  );
}

/**
 * The value of the cookie `name` in a `document.cookie` string: what follows `name=` in the
 * first part that starts with it, after leading white space. `undefined` when there is none.
 */
export function readCookieValue(cookie: string, name: string): string | undefined {
  const prefix = `${name}=`;
  for (const part of cookie.split(';')) {
    const trimmed = part.replace(/^\s+/, '');
    if (trimmed.startsWith(prefix)) return trimmed.slice(prefix.length);
  }
  return undefined;
}

/**
 * Whether development warnings should be shown. A bundler replaces `process.env.NODE_ENV`;
 * a plain page has no `process`, and counts as production.
 */
export function isDevelopment(): boolean {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
}

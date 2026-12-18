/**
 * The theme cookie helpers, for server code and for apps that read or write the cookie
 * themselves. The cookie is the one the theme controller in `@ship-it-ui/ui/theme` keeps with
 * `storage: 'cookie'`: its name, its attributes and the reading of a stored mode are imported
 * from there, and this file holds no copy of them, so the helpers cannot drift from what
 * `ThemeBootstrap` reads and `ThemeToggle` stores.
 *
 * The cookie holds a mode: light, dark or system. These helpers answer with a theme, light or
 * dark, the only thing a server can render. See `parseThemeCookie` for a stored system.
 */

// A type only, so it is erased: the root entry of `@ship-it-ui/ui` is client code, and this
// file is also loaded by `@ship-it-ui/next/server`.
import type { Theme } from '@ship-it-ui/ui';
import {
  DEFAULT_THEME_STORAGE_KEY,
  THEME_COOKIE_ATTRIBUTES,
  THEME_COOKIE_MAX_AGE as CONTROLLER_COOKIE_MAX_AGE,
  parseThemeMode,
  readCookieValue,
} from '@ship-it-ui/ui/theme';

/** The cookie's name: the theme controller's default `storageKey`. */
export const THEME_COOKIE_NAME = DEFAULT_THEME_STORAGE_KEY;

/**
 * How long the cookie is kept, in seconds: one year. The cookie is non-sensitive, so a long
 * lifetime is fine. The controller owns the number, because it is part of the attributes the
 * cookie is written with.
 */
export const THEME_COOKIE_MAX_AGE: number = CONTROLLER_COOKIE_MAX_AGE;

/**
 * The theme a stored cookie value names: `'dark'` or `'light'`, otherwise `undefined`.
 *
 * A stored `'system'` gives `undefined`, as a missing cookie does. System means "what the
 * reader's device prefers", and a server cannot see that, so it has no theme to render. The
 * script `ThemeBootstrap` emits settles it in the browser before the first paint.
 */
export function parseThemeCookie(value: string | null | undefined): Theme | undefined {
  const mode = parseThemeMode(value);
  return mode === 'system' ? undefined : mode;
}

/** The part of the App Router `cookies()` store these helpers use. */
export interface CookieGetter {
  get(name: string): { value: string } | undefined;
}

/**
 * Server helper for the App Router `cookies()` API. Pass `cookies()` (or any object with
 * `.get(name)` that returns `{ value: string }`) and receive the stored theme.
 *
 * It returns `undefined` when nothing valid is stored, and when the stored mode is system:
 * see `parseThemeCookie`. Render no `data-theme` for `undefined`; `ThemeBootstrap` sets it.
 *
 * ```ts
 * import { cookies } from 'next/headers';
 * const theme = getThemeFromCookies(await cookies());
 * ```
 */
export function getThemeFromCookies(cookieStore: CookieGetter): Theme | undefined {
  return parseThemeCookie(cookieStore.get(THEME_COOKIE_NAME)?.value);
}

/**
 * Client-side cookie writer: stores a theme with the attributes the theme controller uses, so
 * the two replace each other's cookie. No-op on the server.
 *
 * It writes the cookie and nothing else: the page keeps its theme, and a theme controller on
 * the page does not hear of it. To change the theme, use `ThemeToggle`, `useTheme` or the
 * controller's `setMode`, which store the choice themselves.
 */
export function writeThemeCookie(theme: Theme): void {
  if (typeof document === 'undefined') return;
  document.cookie = `${THEME_COOKIE_NAME}=${theme}; ${THEME_COOKIE_ATTRIBUTES}`;
}

/**
 * Read the theme cookie from `document.cookie`. `undefined` on the server, when nothing valid
 * is stored, and for a stored system (see `parseThemeCookie`).
 */
export function readThemeCookie(): Theme | undefined {
  if (typeof document === 'undefined') return undefined;
  return parseThemeCookie(readCookieValue(document.cookie, THEME_COOKIE_NAME));
}

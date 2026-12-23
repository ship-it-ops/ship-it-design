/**
 * Public API for `@ship-it-ui/ui/theme`: the React-free entry for server code, build
 * scripts and plain pages. No `'use client'` and no React, so Node and a server component
 * can import it.
 *
 * It is the only entry that exports the functions `createThemeController`,
 * `getThemeController`, `syncThemeColor` and `themeScript`; the root `@ship-it-ui/ui` exports
 * the types, the hooks and the components.
 *
 * It also exports the few rules a server or another package needs to read and write the stored
 * mode as the script and the controller do: the default key, the cookie's lifetime and
 * attributes, `parseThemeMode` and `readCookieValue`. `@ship-it-ui/next` builds its cookie
 * helpers from them, so these rules exist once. The other rules stay internal.
 */
export type {
  Theme,
  ThemeController,
  ThemeControllerOptions,
  ThemeMode,
  ThemeSnapshot,
  ThemeStorage,
} from './theme/types';
export {
  DEFAULT_THEME_STORAGE_KEY,
  THEME_COOKIE_ATTRIBUTES,
  THEME_COOKIE_MAX_AGE,
  parseThemeMode,
  readCookieValue,
} from './theme/rules';
export { themeScript } from './theme/script';
export { createThemeController, getThemeController } from './theme/controller';
export { syncThemeColor } from './theme/theme-color';

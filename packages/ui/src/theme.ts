/**
 * Public API for `@ship-it-ui/ui/theme`: the React-free entry for server code, build
 * scripts and plain pages. No `'use client'` and no React, so Node and a server component
 * can import it.
 *
 * It is the only entry that exports the functions `createThemeController`,
 * `getThemeController`, `syncThemeColor` and `themeScript`; the root `@ship-it-ui/ui` exports
 * the types, the hooks and the components.
 */
export type {
  Theme,
  ThemeController,
  ThemeControllerOptions,
  ThemeMode,
  ThemeSnapshot,
  ThemeStorage,
} from './theme/types';
export { themeScript } from './theme/script';
export { createThemeController, getThemeController } from './theme/controller';
export { syncThemeColor } from './theme/theme-color';

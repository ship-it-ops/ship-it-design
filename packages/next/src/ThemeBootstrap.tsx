import { themeScript, type ThemeControllerOptions } from '@ship-it-ui/ui/theme';
import type { JSX } from 'react';

/**
 * The options of `ThemeBootstrap`: the theme controller's own, under the same names, so one
 * options constant can be given to `ThemeBootstrap` and to `createThemeController`.
 */
export interface ThemeBootstrapProps extends Omit<ThemeControllerOptions, 'storage'> {
  /**
   * Always `'cookie'`: this package keeps the mode in a cookie, so the server can read it.
   * The prop exists so a shared options constant that names its storage type-checks here; any
   * other value is refused. For localStorage, render `ThemeScript` from `@ship-it-ui/ui`.
   */
  storage?: 'cookie';
}

/**
 * ThemeBootstrap — render inside the `<head>` of your App Router root layout. It emits the
 * theme controller's pre-paint script (`themeScript` from `@ship-it-ui/ui/theme`) for cookie
 * storage: a synchronous inline script that reads the theme cookie and sets
 * `<html data-theme>` to `light` or `dark` before the first paint, so the wrong theme never
 * flashes. A stored `system` is resolved there, from the reader's own system theme.
 *
 * Put `suppressHydrationWarning` on `<html>`: the script changes that element before React
 * hydrates it.
 *
 * An app with light and dark only may seed the attribute from `getThemeFromCookies`, which
 * matches what the script sets for a stored theme:
 *
 * ```tsx
 * import { cookies } from 'next/headers';
 * import { ThemeBootstrap } from '@ship-it-ui/next';
 * import { getThemeFromCookies } from '@ship-it-ui/next/server';
 *
 * export default async function RootLayout({ children }) {
 *   const theme = getThemeFromCookies(await cookies());
 *   return (
 *     <html lang="en" data-theme={theme} suppressHydrationWarning>
 *       <head><ThemeBootstrap /></head>
 *       <body>{children}</body>
 *     </html>
 *   );
 * }
 * ```
 *
 * An app that offers System renders no `data-theme` from the server at all. The server
 * cannot know the reader's system theme, and an attribute React has rendered once is React's
 * to remove: when a later render has no theme to give, the one the script set would go with
 * it. Such an app passes its options constant here and to `createThemeController`, which it
 * starts on the client.
 *
 * Bad options throw a `TypeError`, as `themeScript` does.
 */
export function ThemeBootstrap(options: ThemeBootstrapProps): JSX.Element {
  return (
    <script
      // The script must be synchronous and inline — there's no place else to
      // intercept the document before paint.
      dangerouslySetInnerHTML={{ __html: buildBootstrapScript(options) }}
    />
  );
}

ThemeBootstrap.displayName = 'ThemeBootstrap';

/**
 * Returns the inline-script body that `ThemeBootstrap` injects: the text of
 * `themeScript({ storage: 'cookie', ...options })`. Exported so tests (and consumers with a
 * custom layout) can inspect or reuse the source.
 *
 * The text is pinned by a test, because a page that allows the script by its
 * Content-Security-Policy hash breaks when it changes; a change must be announced in a
 * changeset.
 */
export function buildBootstrapScript(options: ThemeBootstrapProps = {}): string {
  const { storage, storageKey, defaultMode } = options;
  // The types allow only 'cookie'. A plain JavaScript caller that asks for another storage is
  // told so here: a script that read the cookie anyway would disagree with their controller.
  if (storage !== undefined && storage !== 'cookie') {
    throw new TypeError(
      `Invalid theme option storage: ThemeBootstrap keeps the mode in a cookie, so expected 'cookie' or nothing; received ${JSON.stringify(storage)}. For localStorage, render ThemeScript from @ship-it-ui/ui.`,
    );
  }
  return themeScript({ storage: 'cookie', storageKey, defaultMode });
}

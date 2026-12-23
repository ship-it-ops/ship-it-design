import type { JSX } from 'react';

import { themeScript } from '../../theme/script';
import type { ThemeControllerOptions } from '../../theme/types';

export interface ThemeScriptProps extends ThemeControllerOptions {
  /** The nonce your Content-Security-Policy allows inline scripts by. */
  nonce?: string;
}

/**
 * Renders the theme controller's pre-paint script, `themeScript(options)`, as an inline
 * `<script>`, so `<html>` carries the stored theme before the first paint.
 *
 * Render it in `<head>` of server-rendered HTML: a Next.js root layout, react-router's
 * framework `Layout`, or a page made with `renderToString`. Put `suppressHydrationWarning` on
 * `<html>`, because the script changes `<html>` before React hydrates it. Pass the same
 * options to `createThemeController` from `@ship-it-ui/ui/theme` on the client.
 *
 * It is for server-rendered HTML only: a script React renders on the client never runs (React
 * does not run scripts it creates). A single-page app built from a static `index.html` puts
 * the text of `themeScript(options)` into that file at build time instead.
 *
 * Bad options throw a `TypeError`, as `themeScript` does.
 */
export function ThemeScript({ nonce, ...options }: ThemeScriptProps): JSX.Element {
  return (
    <script
      nonce={nonce}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: themeScript(options) }}
    />
  );
}

ThemeScript.displayName = 'ThemeScript';

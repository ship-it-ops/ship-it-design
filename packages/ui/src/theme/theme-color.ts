/**
 * Keeps `<meta name="theme-color">` in step with the theme controller. No React and no
 * browser global at module scope, so Node can import it.
 */
import { getThemeStoreSnapshot, subscribeThemeStore } from './controller';
import type { Theme } from './types';

const THEME_COLOR_SELECTOR = 'meta[name="theme-color"]';

function stopNothing(): void {}

function inBrowser(): boolean {
  return typeof window !== 'undefined' && typeof document !== 'undefined';
}

/** `value`, when it is a non-empty string; otherwise a `TypeError` naming the colour. */
function checkColor(name: Theme, value: unknown): string {
  if (typeof value === 'string' && value !== '') return value;
  const received = typeof value === 'string' ? '""' : `a value of type ${typeof value}`;
  throw new TypeError(
    `Invalid theme color ${name}: expected a non-empty string; received ${received}.`,
  );
}

/** The page's first theme-color tag, or a new one added to `<head>`. */
function themeColorMeta(): HTMLMetaElement {
  const found = document.querySelector<HTMLMetaElement>(THEME_COLOR_SELECTOR);
  if (found) return found;
  const meta = document.createElement('meta');
  meta.name = 'theme-color';
  (document.head ?? document.documentElement).append(meta);
  return meta;
}

/**
 * Sets the content of `<meta name="theme-color">`, which colours the browser's own interface,
 * to `colors.light` or `colors.dark` from the theme controller's resolved theme: now, and on
 * every change. It follows the page's controller whether that starts before or after this call.
 * Until the controller has a theme, the page is left as it is; then the first theme-color tag
 * is used, or one is added to `<head>`.
 *
 * Returns a function that stops following and leaves the tag as it is. Without a browser it
 * returns a function that does nothing. Throws a `TypeError` when a colour is not a non-empty
 * string.
 */
export function syncThemeColor(colors: { light: string; dark: string }): () => void {
  if (typeof colors !== 'object' || colors === null) {
    throw new TypeError(
      `Invalid theme colors: expected an object with light and dark; received ${colors === null ? 'null' : `a value of type ${typeof colors}`}.`,
    );
  }
  const byTheme: Readonly<Record<Theme, string>> = {
    light: checkColor('light', colors.light),
    dark: checkColor('dark', colors.dark),
  };
  if (!inBrowser()) return stopNothing;

  function update(): void {
    const resolved = getThemeStoreSnapshot().resolved;
    if (resolved === undefined) return;
    const meta = themeColorMeta();
    const color = byTheme[resolved];
    if (meta.getAttribute('content') !== color) meta.setAttribute('content', color);
  }

  update();
  return subscribeThemeStore(update);
}

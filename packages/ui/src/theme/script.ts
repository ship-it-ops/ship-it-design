import {
  PREFERS_DARK_QUERY,
  SCRIPT_OPTIONS_GLOBAL,
  THEME_ATTRIBUTE,
  resolveThemeOptions,
} from './rules';
import type { Theme, ThemeControllerOptions, ThemeMode } from './types';

const MODES: readonly ThemeMode[] = ['light', 'dark', 'system'];
const SYSTEM: ThemeMode = 'system';
const DARK: Theme = 'dark';
const LIGHT: Theme = 'light';

/**
 * A value written into the script as a JavaScript literal. Every `<` becomes `\u003c`, so
 * the text cannot close the `<script>` element it sits in. Valid options hold no `<`; this
 * is a second guard behind `resolveThemeOptions`.
 */
function literal(value: unknown): string {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

/** Reads the stored value from localStorage into `v`. */
const READ_LOCAL = 'try{v=window.localStorage.getItem(k)}catch(e){}';

/** Reads the stored value from the cookie named `k` into `v`, as `readCookieValue` does. */
const READ_COOKIE =
  'try{var c=document.cookie.split(";");for(var i=0;i<c.length;i++){var p=c[i].replace(/^\\s+/,"");if(p.indexOf(k+"=")===0){v=p.slice(k.length+1);break}}}catch(e){}';

/**
 * The text of an inline script that sets the theme on `<html>` before the first paint: put
 * it in a `<script>` in `<head>`. It records the resolved options on
 * `window.__shipItThemeScript`, reads the stored mode, falls back to `defaultMode`, resolves
 * `system` with `matchMedia`, and writes `data-theme` only when the value differs. It is one
 * line of ES5 and throws nothing at run time. Bad options throw a `TypeError` here.
 *
 * The output is pinned by a test, because changing its text changes the
 * Content-Security-Policy hash of every page that uses it; a change must be announced in its
 * changeset.
 */
export function themeScript(options?: ThemeControllerOptions): string {
  const resolved = resolveThemeOptions(options);
  const { storage, storageKey, defaultMode } = resolved;
  const isMode = MODES.map((mode) => `v===${literal(mode)}`).join('||');
  const attribute = literal(THEME_ATTRIBUTE);
  return [
    '(function(){try{',
    `window.${SCRIPT_OPTIONS_GLOBAL}=${literal(resolved)};`,
    `var k=${literal(storageKey)},d=${literal(defaultMode)},v=null;`,
    storage === 'cookie' ? READ_COOKIE : READ_LOCAL,
    `var m=${isMode}?v:d,t=m;`,
    `if(m===${literal(SYSTEM)}){t=${literal(DARK)};try{if(typeof window.matchMedia==="function"&&!window.matchMedia(${literal(PREFERS_DARK_QUERY)}).matches)t=${literal(LIGHT)}}catch(e){}}`,
    `var h=document.documentElement;if(h.getAttribute(${attribute})!==t)h.setAttribute(${attribute},t)`,
    '}catch(e){}})();',
  ].join('');
}

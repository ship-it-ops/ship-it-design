import { JSDOM } from 'jsdom';
import { describe, expect, it } from 'vitest';

import { DEFAULT_THEME_OPTIONS } from './rules';
import { themeScript } from './script';

/*
 * Each case loads a fresh page whose first <body> child is a probe script. The probe runs
 * while the parser reaches it, before the rest of the body exists, so what it records is
 * the theme the page shows on its first paint.
 */
const KEY = DEFAULT_THEME_OPTIONS.storageKey;

type PageWindow = Window & typeof globalThis;

/** Loads the page with `headScript` in <head> (none for the control page) and returns what the probe saw. */
function probe(headScript: string | undefined, seed: (window: PageWindow) => void = () => {}) {
  const head = headScript === undefined ? '' : `<script>${headScript}</script>`;
  const dom = new JSDOM(
    `<!doctype html><html><head>${head}</head><body><script>window.__probe = document.documentElement.getAttribute('data-theme');</script><p>Body</p></body></html>`,
    { runScripts: 'dangerously', url: 'https://app.example/', beforeParse: seed },
  );
  try {
    return (dom.window as unknown as { __probe: unknown }).__probe;
  } finally {
    dom.window.close();
  }
}

/** Gives the page a `matchMedia` whose every query matches, or not, as given. */
function prefersDark(matches: boolean) {
  return (window: PageWindow) => {
    window.matchMedia = (query: string) => ({ matches, media: query }) as MediaQueryList;
  };
}

describe('themeScript before the first paint', () => {
  it('shows light for a light mode in localStorage', () => {
    expect(probe(themeScript(), (window) => window.localStorage.setItem(KEY, 'light'))).toBe(
      'light',
    );
  });

  it('shows dark for a system mode when the page prefers dark', () => {
    expect(
      probe(themeScript(), (window) => {
        window.localStorage.setItem(KEY, 'system');
        prefersDark(true)(window);
      }),
    ).toBe('dark');
  });

  it('shows light for a system mode when the page does not prefer dark', () => {
    expect(
      probe(themeScript(), (window) => {
        window.localStorage.setItem(KEY, 'system');
        prefersDark(false)(window);
      }),
    ).toBe('light');
  });

  it('shows the default, dark, when nothing is stored', () => {
    expect(probe(themeScript())).toBe('dark');
  });

  it('shows light for a light mode in the cookie', () => {
    expect(
      probe(themeScript({ storage: 'cookie' }), (window) => {
        window.document.cookie = `${KEY}=light; path=/`;
      }),
    ).toBe('light');
  });

  it('shows no theme on a control page without the script, so the probe can fail', () => {
    expect(probe(undefined, (window) => window.localStorage.setItem(KEY, 'light'))).toBeNull();
  });
});

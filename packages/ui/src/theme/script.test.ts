import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEFAULT_THEME_OPTIONS, SCRIPT_OPTIONS_GLOBAL, resolveThemeOptions } from './rules';
import { themeScript } from './script';
import type { ThemeControllerOptions } from './types';

/*
 * These two strings are pinned on purpose. A page that allows the script by its
 * Content-Security-Policy hash breaks when one character of the output changes, so a
 * change here must be deliberate and announced in its changeset.
 */
const PINNED_LOCAL =
  '(function(){try{window.__shipItThemeScript={"storage":"local","storageKey":"ship-it-theme","defaultMode":"dark"};var k="ship-it-theme",d="dark",v=null;try{v=window.localStorage.getItem(k)}catch(e){}var m=v==="light"||v==="dark"||v==="system"?v:d,t=m;if(m==="system"){t="dark";try{if(typeof window.matchMedia==="function"&&!window.matchMedia("(prefers-color-scheme: dark)").matches)t="light"}catch(e){}}var h=document.documentElement;if(h.getAttribute("data-theme")!==t)h.setAttribute("data-theme",t)}catch(e){}})();';
const PINNED_COOKIE =
  '(function(){try{window.__shipItThemeScript={"storage":"cookie","storageKey":"ship-it-theme","defaultMode":"dark"};var k="ship-it-theme",d="dark",v=null;try{var c=document.cookie.split(";");for(var i=0;i<c.length;i++){var p=c[i].replace(/^\\s+/,"");if(p.indexOf(k+"=")===0){v=p.slice(k.length+1);break}}}catch(e){}var m=v==="light"||v==="dark"||v==="system"?v:d,t=m;if(m==="system"){t="dark";try{if(typeof window.matchMedia==="function"&&!window.matchMedia("(prefers-color-scheme: dark)").matches)t="light"}catch(e){}}var h=document.documentElement;if(h.getAttribute("data-theme")!==t)h.setAttribute("data-theme",t)}catch(e){}})();';

const KEY = DEFAULT_THEME_OPTIONS.storageKey;
const OTHER_KEY = 'app.theme:v1';
const html = document.documentElement;
const setupMatchMedia = window.matchMedia;
const localStorageDescriptor = Object.getOwnPropertyDescriptor(window, 'localStorage');

/** Runs the script in this test's own document, as a browser runs an inline script. */
function run(options?: ThemeControllerOptions): void {
  new Function(themeScript(options))();
}

/** What the script recorded on `window`. */
function recordedOptions(): unknown {
  return (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
}

/** Installs a `matchMedia` whose every query matches, or not, as given. */
function mockMatchMedia(matches: boolean) {
  const matchMedia = vi.fn((query: string) => ({ matches, media: query }) as MediaQueryList);
  window.matchMedia = matchMedia;
  return matchMedia;
}

function setCookie(name: string, value: string): void {
  document.cookie = `${name}=${value}; path=/`;
}

function denied(): never {
  throw new DOMException('denied', 'SecurityError');
}

afterEach(() => {
  vi.restoreAllMocks();
  if (localStorageDescriptor) Object.defineProperty(window, 'localStorage', localStorageDescriptor);
  delete (document as unknown as Record<string, unknown>).cookie;
  localStorage.clear();
  for (const name of [KEY, OTHER_KEY, `x${KEY}`, `${KEY}-x`]) {
    document.cookie = `${name}=; path=/; max-age=0`;
  }
  html.removeAttribute('data-theme');
  delete (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
  window.matchMedia = setupMatchMedia;
});

describe('themeScript text', () => {
  it('is the same on two calls', () => {
    expect(themeScript()).toBe(themeScript());
    expect(themeScript({ storage: 'cookie' })).toBe(themeScript({ storage: 'cookie' }));
  });

  it('is the same for equal options given in another key order', () => {
    expect(themeScript({ defaultMode: 'system', storageKey: OTHER_KEY, storage: 'cookie' })).toBe(
      themeScript({ storage: 'cookie', storageKey: OTHER_KEY, defaultMode: 'system' }),
    );
    expect(themeScript({})).toBe(themeScript());
    expect(themeScript({ storage: 'local', storageKey: KEY, defaultMode: 'dark' })).toBe(
      themeScript(),
    );
  });

  it('is pinned for localStorage', () => {
    expect(themeScript()).toBe(PINNED_LOCAL);
  });

  it('is pinned for the cookie', () => {
    expect(themeScript({ storage: 'cookie' })).toBe(PINNED_COOKIE);
  });

  it('emits only the reader for the chosen storage', () => {
    expect(themeScript()).toContain('localStorage');
    expect(themeScript()).not.toContain('document.cookie');
    expect(themeScript({ storage: 'cookie' })).toContain('document.cookie');
    expect(themeScript({ storage: 'cookie' })).not.toContain('localStorage');
  });

  it('writes in the options it is given', () => {
    const script = themeScript({ storageKey: OTHER_KEY, defaultMode: 'system' });
    expect(script).toContain(`var k="${OTHER_KEY}",d="system"`);
  });

  it('stays under 1,024 characters with the longest key', () => {
    const script = themeScript({
      storage: 'cookie',
      storageKey: 'k'.repeat(100),
      defaultMode: 'system',
    });
    expect(script.length).toBeLessThan(1024);
  });

  it('is one line of ES5', () => {
    for (const script of [themeScript(), themeScript({ storage: 'cookie' })]) {
      expect(script).not.toContain('=>');
      expect(script).not.toContain('`');
      expect(script).not.toContain('let ');
      expect(script).not.toContain('const ');
      expect(script).not.toContain('\n');
    }
  });

  it.each<[string, Record<string, unknown>]>([
    ['an unknown storage', { storage: 'session' }],
    ['an unknown defaultMode', { defaultMode: 'blue' }],
    ['a storageKey with a closing script tag', { storageKey: 'a</script>' }],
    ['a storageKey with a __Host- prefix', { storageKey: '__Host-x' }],
    ['a storageKey with a __Http- prefix', { storageKey: '__Http-x' }],
    ['a storageKey that is an object with a toString', { storageKey: { toString: () => 'ok' } }],
  ])('throws a TypeError for %s', (_label, options) => {
    expect(() => themeScript(options as ThemeControllerOptions)).toThrow(TypeError);
  });
});

describe('themeScript run in the page', () => {
  it.each<ThemeControllerOptions | undefined>([
    undefined,
    { storage: 'cookie' },
    { storage: 'cookie', storageKey: OTHER_KEY, defaultMode: 'system' },
  ])('records the resolved options on window for %o', (options) => {
    run(options);
    expect(recordedOptions()).toEqual(resolveThemeOptions(options));
  });

  it('applies a light mode kept in localStorage', () => {
    localStorage.setItem(KEY, 'light');
    run();
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('applies a dark mode kept in localStorage over a light default', () => {
    localStorage.setItem(KEY, 'dark');
    run({ defaultMode: 'light' });
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it('reads the key it is given', () => {
    localStorage.setItem(KEY, 'dark');
    localStorage.setItem(OTHER_KEY, 'light');
    run({ storageKey: OTHER_KEY });
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('applies the default, dark, when nothing is stored', () => {
    run();
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it('applies a light default when nothing is stored', () => {
    run({ defaultMode: 'light' });
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('applies a light mode kept in the cookie', () => {
    setCookie(KEY, 'light');
    run({ storage: 'cookie' });
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('reads the cookie it is named, not one whose name begins the same', () => {
    setCookie(`${KEY}-x`, 'light');
    run({ storage: 'cookie' });
    expect(html.getAttribute('data-theme')).toBe('dark');
    setCookie(KEY, 'light');
    run({ storage: 'cookie' });
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it.each(['xship-it-theme=light', 'ship-it-theme-x=light'])(
    'applies the default for the cookie %s, whose name only contains the key',
    (cookie) => {
      document.cookie = `${cookie}; path=/`;
      run({ storage: 'cookie' });
      expect(html.getAttribute('data-theme')).toBe('dark');
      run({ storage: 'cookie', defaultMode: 'light' });
      expect(html.getAttribute('data-theme')).toBe('light');
    },
  );

  it('ignores the cookie with localStorage, and localStorage with the cookie', () => {
    setCookie(KEY, 'light');
    run();
    expect(html.getAttribute('data-theme')).toBe('dark');
    document.cookie = `${KEY}=; path=/; max-age=0`;
    localStorage.setItem(KEY, 'light');
    run({ storage: 'cookie' });
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it.each(['blue', 'Light', '', 'light '])('applies the default for a stored %j', (stored) => {
    localStorage.setItem(KEY, stored);
    run({ defaultMode: 'light' });
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('applies the default, and throws nothing, when getItem throws', () => {
    localStorage.setItem(KEY, 'dark');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(denied);
    expect(() => run({ defaultMode: 'light' })).not.toThrow();
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('applies the default, and throws nothing, when reading localStorage throws', () => {
    Object.defineProperty(window, 'localStorage', { configurable: true, get: denied });
    expect(() => run({ defaultMode: 'light' })).not.toThrow();
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('applies the default, and throws nothing, when reading the cookie throws', () => {
    setCookie(KEY, 'dark');
    Object.defineProperty(document, 'cookie', { configurable: true, get: denied });
    expect(() => run({ storage: 'cookie', defaultMode: 'light' })).not.toThrow();
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('resolves a stored system mode to dark when the page prefers dark', () => {
    localStorage.setItem(KEY, 'system');
    const matchMedia = mockMatchMedia(true);
    run();
    expect(html.getAttribute('data-theme')).toBe('dark');
    expect(matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
  });

  it('resolves a stored system mode to light when the page does not prefer dark', () => {
    localStorage.setItem(KEY, 'system');
    mockMatchMedia(false);
    run();
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('resolves a stored system mode to dark when there is no matchMedia', () => {
    localStorage.setItem(KEY, 'system');
    (window as unknown as Record<string, unknown>).matchMedia = undefined;
    expect(() => run({ defaultMode: 'light' })).not.toThrow();
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it('resolves a system default the same way', () => {
    mockMatchMedia(false);
    run({ defaultMode: 'system' });
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('does not call matchMedia unless the mode is system', () => {
    localStorage.setItem(KEY, 'light');
    const matchMedia = mockMatchMedia(true);
    run();
    expect(matchMedia).not.toHaveBeenCalled();
  });

  it('replaces a different theme already on <html>', () => {
    html.setAttribute('data-theme', 'dark');
    localStorage.setItem(KEY, 'light');
    run();
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('leaves the attribute untouched when it already holds the theme', () => {
    html.setAttribute('data-theme', 'light');
    localStorage.setItem(KEY, 'light');
    const observer = new MutationObserver(() => {});
    observer.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    run();
    const records = observer.takeRecords();
    observer.disconnect();
    expect(records).toHaveLength(0);
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('records a write when the attribute changes, which shows the observer above can see one', () => {
    html.setAttribute('data-theme', 'dark');
    localStorage.setItem(KEY, 'light');
    const observer = new MutationObserver(() => {});
    observer.observe(html, { attributes: true, attributeFilter: ['data-theme'] });
    run();
    const records = observer.takeRecords();
    observer.disconnect();
    expect(records).toHaveLength(1);
  });
});

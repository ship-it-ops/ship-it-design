import type { Theme } from '@ship-it-ui/ui';
import {
  createThemeController,
  getThemeController,
  readCookieValue,
  themeScript,
} from '@ship-it-ui/ui/theme';
import { act, type ReactElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { getThemeFromCookies, THEME_COOKIE_NAME } from './theme-cookie';
import { buildBootstrapScript, ThemeBootstrap, type ThemeBootstrapProps } from './ThemeBootstrap';

/*
 * Pinned on purpose. A page that allows this script by its Content-Security-Policy hash
 * breaks when one character of the output changes, so a change here must be deliberate and
 * announced in a changeset of `@ship-it-ui/next`.
 *
 * Last changed on purpose on 2026-12-17: `ThemeBootstrap` stopped carrying a script of its own
 * and now emits the theme controller's, so a stored `system` is resolved before the first
 * paint. The text is `themeScript({ storage: 'cookie' })` from `@ship-it-ui/ui/theme`.
 */
const PINNED_SCRIPT =
  '(function(){try{window.__shipItThemeScript={"storage":"cookie","storageKey":"ship-it-theme","defaultMode":"dark"};var k="ship-it-theme",d="dark",v=null;try{var c=document.cookie.split(";");for(var i=0;i<c.length;i++){var p=c[i].replace(/^\\s+/,"");if(p.indexOf(k+"=")===0){v=p.slice(k.length+1);break}}}catch(e){}var m=v==="light"||v==="dark"||v==="system"?v:d,t=m;if(m==="system"){t="dark";try{if(typeof window.matchMedia==="function"&&!window.matchMedia("(prefers-color-scheme: dark)").matches)t="light"}catch(e){}}var h=document.documentElement;if(h.getAttribute("data-theme")!==t)h.setAttribute("data-theme",t)}catch(e){}})();';
const PINNED_MARKUP = `<script>${PINNED_SCRIPT}</script>`;

const OTHER_NAME = 'acme.theme:v1';
const html = document.documentElement;
const setupMatchMedia = window.matchMedia;

/** Runs the script in this test's own document, as a browser runs an inline script. */
function run(options?: ThemeBootstrapProps): void {
  new Function(buildBootstrapScript(options))();
}

/** Installs a `matchMedia` whose every query matches, or not, as given. */
function mockSystemPrefersDark(prefersDark: boolean): void {
  window.matchMedia = vi.fn(
    (query: string) => ({ matches: prefersDark, media: query }) as MediaQueryList,
  );
}

function storeCookie(value: string, name: string = THEME_COOKIE_NAME): void {
  document.cookie = `${name}=${value}; path=/`;
}

afterEach(() => {
  vi.restoreAllMocks();
  getThemeController()?.destroy();
  for (const name of [THEME_COOKIE_NAME, OTHER_NAME]) {
    document.cookie = `${name}=; path=/; max-age=0`;
  }
  html.removeAttribute('data-theme');
  delete (window as unknown as Record<string, unknown>).__shipItThemeScript;
  window.matchMedia = setupMatchMedia;
});

describe('ThemeBootstrap', () => {
  it('renders exactly the pinned markup and script', () => {
    expect(buildBootstrapScript()).toBe(PINNED_SCRIPT);
    expect(renderToStaticMarkup(<ThemeBootstrap />)).toBe(PINNED_MARKUP);
  });

  it("emits the theme controller's script for cookie storage, not a script of its own", () => {
    expect(buildBootstrapScript()).toBe(themeScript({ storage: 'cookie' }));
  });

  it('the script references the canonical cookie name', () => {
    const script = buildBootstrapScript();
    expect(script).toContain(THEME_COOKIE_NAME);
  });

  it('the script sets data-theme="light" when the cookie is light', () => {
    storeCookie('light');
    run();
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('the script sets data-theme="dark" when the cookie is dark', () => {
    html.setAttribute('data-theme', 'light');
    storeCookie('dark');
    run();
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it('the script sets the default, dark, when no cookie is present', () => {
    run();
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it('the script sets the default when the cookie holds no mode', () => {
    storeCookie('blue');
    run();
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it('the script resolves a stored system to light when the system does not prefer dark', () => {
    storeCookie('system');
    mockSystemPrefersDark(false);
    run();
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('the script resolves a stored system to dark when the system prefers dark', () => {
    html.setAttribute('data-theme', 'light');
    storeCookie('system');
    mockSystemPrefersDark(true);
    run();
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it('agrees with a cookie controller: starting one changes nothing and warns of nothing', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    storeCookie('system');
    mockSystemPrefersDark(false);
    run();
    const controller = createThemeController({ storage: 'cookie' });
    controller.start();
    expect(controller.getMode()).toBe('system');
    expect(controller.getResolved()).toBe('light');
    expect(html.getAttribute('data-theme')).toBe('light');
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('ThemeBootstrap options', () => {
  it('takes the default mode and the cookie name, as the theme controller names them', () => {
    const options = { storageKey: OTHER_NAME, defaultMode: 'system' } as const;
    const expected = themeScript({ storage: 'cookie', ...options });
    expect(buildBootstrapScript(options)).toBe(expected);
    expect(renderToStaticMarkup(<ThemeBootstrap {...options} />)).toBe(
      `<script>${expected}</script>`,
    );
  });

  it('takes the options constant an app shares with its controller, storage included', () => {
    const theme = { storage: 'cookie', defaultMode: 'system' } as const;
    expect(buildBootstrapScript(theme)).toBe(themeScript(theme));
    expect(renderToStaticMarkup(<ThemeBootstrap {...theme} />)).toBe(
      `<script>${themeScript(theme)}</script>`,
    );
  });

  it('uses the default mode when nothing is stored', () => {
    mockSystemPrefersDark(false);
    run({ defaultMode: 'system' });
    expect(html.getAttribute('data-theme')).toBe('light');
    run({ defaultMode: 'light' });
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('reads the cookie it is named', () => {
    storeCookie('dark');
    storeCookie('light', OTHER_NAME);
    run({ storageKey: OTHER_NAME });
    expect(html.getAttribute('data-theme')).toBe('light');
  });

  it('refuses any storage but the cookie with a TypeError naming the option', () => {
    const local = { storage: 'local' } as unknown as ThemeBootstrapProps;
    expect(() => buildBootstrapScript(local)).toThrow(TypeError);
    expect(() => buildBootstrapScript(local)).toThrow(/storage/);
    expect(() => renderToStaticMarkup(<ThemeBootstrap {...local} />)).toThrow(TypeError);
  });

  it('refuses a bad option with a TypeError, as the theme controller does', () => {
    expect(() => buildBootstrapScript({ storageKey: 'a</script>' })).toThrow(TypeError);
    expect(() =>
      buildBootstrapScript({ defaultMode: 'blue' } as unknown as ThemeBootstrapProps),
    ).toThrow(TypeError);
  });
});

/*
 * What the server may render on `<html>`, checked by hydrating a root layout over the HTML
 * the server sent, after the inline script has run, as in a browser. React reports an
 * attribute that differs through `console.error`, and anything worse as a recoverable error.
 */
describe('ThemeBootstrap under hydration', () => {
  let root: Root | undefined;

  interface LayoutProps extends ThemeBootstrapProps {
    /** `data-theme` as the server renders it: what `getThemeFromCookies` returned, or nothing. */
    seed?: Theme;
    suppressHydrationWarning?: boolean;
  }

  function Layout({ seed, suppressHydrationWarning, ...options }: LayoutProps) {
    return (
      <html lang="en" data-theme={seed} suppressHydrationWarning={suppressHydrationWarning}>
        <head>
          <ThemeBootstrap {...options} />
        </head>
        <body>
          <p>Page</p>
        </body>
      </html>
    );
  }

  /** The stored theme as the server finds it. The request's cookies are the document's here. */
  function themeOnServer(): Theme | undefined {
    return getThemeFromCookies({
      get: (name) => {
        const value = readCookieValue(document.cookie, name);
        return value === undefined ? undefined : { value };
      },
    });
  }

  /**
   * Puts the document in the state a browser has it in when React starts to hydrate: the
   * server's HTML parsed, and its inline script run.
   */
  function loadServerHtml(layout: ReactElement): void {
    const served = new DOMParser().parseFromString(renderToString(layout), 'text/html');
    for (const { name } of [...html.attributes]) html.removeAttribute(name);
    for (const { name, value } of [...served.documentElement.attributes]) {
      html.setAttribute(name, value);
    }
    document.head.innerHTML = served.head.innerHTML;
    document.body.innerHTML = served.body.innerHTML;
    // A script set through innerHTML never runs, so run the one the page was served with.
    new Function(document.head.querySelector('script')!.textContent)();
  }

  /** Hydrates the layout, and returns what React reported while doing so. */
  async function hydrate(layout: ReactElement): Promise<unknown[]> {
    const reported: unknown[] = [];
    vi.spyOn(console, 'error').mockImplementation((...args: unknown[]) => {
      reported.push(args);
    });
    await act(async () => {
      root = hydrateRoot(document, layout, {
        onRecoverableError: (error) => reported.push(error),
      });
    });
    return reported;
  }

  afterEach(async () => {
    const mounted = root;
    root = undefined;
    if (mounted) await act(async () => mounted.unmount());
    for (const { name } of [...html.attributes]) html.removeAttribute(name);
    document.head.innerHTML = '';
    document.body.innerHTML = '';
  });

  it.each(['light', 'dark'] as const)(
    'hydrates without a report over a stored %s the server rendered on <html>',
    async (stored) => {
      storeCookie(stored);
      const seed = themeOnServer();
      expect(seed).toBe(stored);
      const layout = <Layout seed={seed} />;
      loadServerHtml(layout);

      expect(await hydrate(layout)).toEqual([]);
      expect(html.getAttribute('data-theme')).toBe(stored);
    },
  );

  it('hydrates without a report when nothing is stored and <html> suppresses the warning', async () => {
    const seed = themeOnServer();
    expect(seed).toBeUndefined();
    const layout = <Layout seed={seed} suppressHydrationWarning />;
    loadServerHtml(layout);

    expect(await hydrate(layout)).toEqual([]);
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  it.each([
    ['light', false],
    ['dark', true],
  ] as const)(
    'settles a stored system as %s before hydration, which keeps it, and so does a later render',
    async (expected, prefersDark) => {
      storeCookie('system');
      mockSystemPrefersDark(prefersDark);
      // The server does not know the reader's system theme: it has nothing to render.
      expect(themeOnServer()).toBeUndefined();
      const layout = <Layout storage="cookie" defaultMode="system" suppressHydrationWarning />;
      loadServerHtml(layout);
      expect(html.getAttribute('data-theme')).toBe(expected);

      expect(await hydrate(layout)).toEqual([]);
      expect(html.getAttribute('data-theme')).toBe(expected);

      // A refresh renders the layout again. React never rendered the attribute, so it leaves it.
      await act(async () => root!.render(layout));
      expect(html.getAttribute('data-theme')).toBe(expected);
    },
  );

  /*
   * The two tests below pin React's behaviour, not this package's: they are the reasons for
   * what the docs tell an app to do. If one fails after a React upgrade, the advice it backs
   * may no longer be needed.
   */

  // Why the docs put `suppressHydrationWarning` on <html>: the script always writes the
  // attribute, and with nothing stored the server rendered none.
  it('is reported in development when nothing is stored and <html> does not suppress the warning', async () => {
    const layout = <Layout seed={themeOnServer()} />;
    loadServerHtml(layout);

    const reported = await hydrate(layout);
    expect(reported).toHaveLength(1);
    expect(JSON.stringify(reported[0])).toContain('data-theme');
    // React reports the difference and leaves the attribute as the script set it.
    expect(html.getAttribute('data-theme')).toBe('dark');
  });

  // Why an app that offers System renders no `data-theme` from the server: once React has
  // rendered the attribute it removes it when a later render has none, and for a stored
  // system the server has none.
  it('loses the theme on a later render when the server rendered it and then has none', async () => {
    storeCookie('light');
    mockSystemPrefersDark(false);
    const seeded = <Layout seed={themeOnServer()} defaultMode="system" suppressHydrationWarning />;
    loadServerHtml(seeded);
    await hydrate(seeded);
    expect(html.getAttribute('data-theme')).toBe('light');

    // The reader chooses System, which shows light here, and the layout is rendered again.
    createThemeController({ storage: 'cookie', defaultMode: 'system' }).setMode('system');
    expect(html.getAttribute('data-theme')).toBe('light');
    expect(themeOnServer()).toBeUndefined();
    await act(async () =>
      root!.render(<Layout seed={themeOnServer()} defaultMode="system" suppressHydrationWarning />),
    );

    // No attribute is the dark theme: the page went dark for a reader whose system is light.
    expect(html.hasAttribute('data-theme')).toBe(false);
  });
});

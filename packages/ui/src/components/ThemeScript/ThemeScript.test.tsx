import { act, type ReactElement } from 'react';
import { hydrateRoot, type Root } from 'react-dom/client';
import { renderToStaticMarkup, renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { SCRIPT_OPTIONS_GLOBAL, THEME_ATTRIBUTE } from '../../theme/rules';
import { themeScript } from '../../theme/script';

import { ThemeScript } from './ThemeScript';

describe('ThemeScript markup', () => {
  it('renders a script holding themeScript(options), with the nonce', () => {
    expect(
      renderToStaticMarkup(<ThemeScript storageKey="k" defaultMode="system" nonce="abc" />),
    ).toBe(
      `<script nonce="abc">${themeScript({ storageKey: 'k', defaultMode: 'system' })}</script>`,
    );
  });

  it('renders no nonce attribute without a nonce', () => {
    expect(renderToStaticMarkup(<ThemeScript storageKey="k" defaultMode="system" />)).toBe(
      `<script>${themeScript({ storageKey: 'k', defaultMode: 'system' })}</script>`,
    );
  });

  it('passes the storage option to themeScript too', () => {
    expect(
      renderToStaticMarkup(<ThemeScript storage="cookie" storageKey="k" defaultMode="light" />),
    ).toBe(
      `<script>${themeScript({ storage: 'cookie', storageKey: 'k', defaultMode: 'light' })}</script>`,
    );
  });

  it('throws a TypeError for a bad storageKey', () => {
    expect(() => renderToStaticMarkup(<ThemeScript storageKey="a b" />)).toThrow(TypeError);
  });
});

/*
 * These tests write a server-rendered page into the test's own document, which runs its
 * inline script as a browser would (vitest's jsdom runs scripts), then hydrate the whole
 * document and record what React logs.
 */
describe('ThemeScript in a hydrated page', () => {
  const KEY = 'k';
  let root: Root | undefined;

  afterEach(() => {
    const current = root;
    if (current) act(() => current.unmount());
    root = undefined;
    vi.restoreAllMocks();
    localStorage.clear();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
    delete (window as unknown as Record<string, unknown>)[SCRIPT_OPTIONS_GLOBAL];
  });

  /** A whole page with `script` in `<head>`, as an app's root layout renders one. */
  function Page({ suppress, script }: { suppress: boolean; script: ReactElement }) {
    return (
      <html lang="en" suppressHydrationWarning={suppress}>
        <head>{script}</head>
        <body>
          <p>Body</p>
        </body>
      </html>
    );
  }

  /** Replaces the document with the server's markup for `page`, running its inline script. */
  function serve(page: ReactElement): void {
    const markup = renderToString(page);
    document.open();
    document.write(markup);
    document.close();
  }

  /** Hydrates the document with `page` and returns each message logged by console.error. */
  async function hydrate(page: ReactElement): Promise<string[]> {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    await act(async () => {
      root = hydrateRoot(document, page);
    });
    return error.mock.calls.map((args) => args.map(String).join(' '));
  }

  /** The script element the served page holds. */
  function servedScript(): HTMLScriptElement {
    const script = document.head.querySelector('script');
    if (!script) throw new Error('the served page has no script');
    return script;
  }

  it('lets its script set the theme before hydration, and hydrates quietly with suppressHydrationWarning on <html>', async () => {
    localStorage.setItem(KEY, 'light');
    const page = <Page suppress script={<ThemeScript storageKey={KEY} />} />;
    serve(page);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light');

    expect(await hydrate(page)).toEqual([]);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light');
  });

  it('logs a mismatch naming data-theme without suppressHydrationWarning on <html>', async () => {
    localStorage.setItem(KEY, 'light');
    const page = <Page suppress={false} script={<ThemeScript storageKey={KEY} />} />;
    serve(page);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light');

    const errors = await hydrate(page);
    expect(errors.some((message) => message.includes(THEME_ATTRIBUTE))).toBe(true);
  });

  it('hydrates quietly after the browser blanked its nonce', async () => {
    localStorage.setItem(KEY, 'light');
    const page = <Page suppress script={<ThemeScript storageKey={KEY} nonce="abc" />} />;
    serve(page);
    expect(servedScript().getAttribute('nonce')).toBe('abc');
    // A browser empties the attribute after parsing when the policy came in a header.
    servedScript().setAttribute('nonce', '');

    expect(await hydrate(page)).toEqual([]);
  });

  it('logs a nonce mismatch for a plain script whose nonce was blanked, which the test above relies on', async () => {
    localStorage.setItem(KEY, 'light');
    const script = (
      <script nonce="abc" dangerouslySetInnerHTML={{ __html: themeScript({ storageKey: KEY }) }} />
    );
    const page = <Page suppress script={script} />;
    serve(page);
    servedScript().setAttribute('nonce', '');

    const errors = await hydrate(page);
    expect(errors.some((message) => message.includes('nonce'))).toBe(true);
  });
});

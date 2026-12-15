import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { THEME_COOKIE_NAME } from './theme-cookie';
import { buildBootstrapScript, ThemeBootstrap } from './ThemeBootstrap';

// Captured from the code at 19fd134. Existing Next.js apps must see no new hydration warning on
// a patch, so ThemeBootstrap's output may not change by a single byte: never edit these to make
// the test pass.
const PINNED_SCRIPT =
  "(function(){try{var m=document.cookie.match(/(?:^|; )ship-it-theme=(dark|light)/);var t=m&&m[1];if(t==='light'){document.documentElement.setAttribute('data-theme','light');}else if(t==='dark'){document.documentElement.removeAttribute('data-theme');}}catch(_){}})();";
const PINNED_MARKUP =
  "<script>(function(){try{var m=document.cookie.match(/(?:^|; )ship-it-theme=(dark|light)/);var t=m&&m[1];if(t==='light'){document.documentElement.setAttribute('data-theme','light');}else if(t==='dark'){document.documentElement.removeAttribute('data-theme');}}catch(_){}})();</script>";

describe('ThemeBootstrap', () => {
  it('renders exactly the markup and script captured before the theme controller', () => {
    expect(buildBootstrapScript()).toBe(PINNED_SCRIPT);
    expect(renderToStaticMarkup(<ThemeBootstrap />)).toBe(PINNED_MARKUP);
  });

  it('the script references the canonical cookie name', () => {
    const script = buildBootstrapScript();
    expect(script).toContain(THEME_COOKIE_NAME);
  });

  it('the script sets data-theme="light" when the cookie is light', () => {
    document.documentElement.removeAttribute('data-theme');
    document.cookie = `${THEME_COOKIE_NAME}=light; path=/`;

    new Function(buildBootstrapScript())();
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    document.cookie = `${THEME_COOKIE_NAME}=; path=/; max-age=0`;
  });

  it('the script clears data-theme when the cookie is dark', () => {
    document.documentElement.setAttribute('data-theme', 'light');
    document.cookie = `${THEME_COOKIE_NAME}=dark; path=/`;

    new Function(buildBootstrapScript())();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
    document.cookie = `${THEME_COOKIE_NAME}=; path=/; max-age=0`;
  });

  it('the script is a no-op when no cookie is present', () => {
    document.documentElement.removeAttribute('data-theme');
    document.cookie = `${THEME_COOKIE_NAME}=; path=/; max-age=0`;

    new Function(buildBootstrapScript())();
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false);
  });
});

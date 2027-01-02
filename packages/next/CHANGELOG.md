# @ship-it-ui/next

## 0.0.22

### Patch Changes

- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
  - @ship-it-ui/ui@0.0.24

## 0.0.21

### Patch Changes

- fe52b16: The package now includes its `CHANGELOG.md`. Every release before 1.0 is a patch, so the changelog, not the version number, says when behaviour changes. The docs page "Upgrading and stability" says how those entries are marked.
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
  - @ship-it-ui/ui@0.0.23

## 0.0.20

### Patch Changes

- a9b2787: A TypeScript project that `require`s one of these packages now gets the CommonJS type
  declarations. Each entry that has a `require` condition names its types inside `import` and
  `require`: the `.d.ts` file for `import`, the `.d.cts` file that the build already wrote for
  `require`. Before, both read the `.d.ts` file, which TypeScript on `node16` or `nodenext` takes
  as an ES module in these `"type": "module"` packages, so a CommonJS consumer got the wrong
  module kind (error TS1471 or TS1479). The files each condition loads at run time are unchanged.
- a9b2787: Dependency and security refresh: runtime bumps from the dependabot patches
  group (@radix-ui/\*, @xyflow/react 12.11.3, @iconify-json/\*), maplibre-gl
  5.24.1 (map), and tooling moves to vitest 5.1.2 / @vitest/coverage-v8 5.1.2,
  next 16.5 (docs site), vite 6.4.4 and typescript-eslint 8.75. Clears every
  open dependabot advisory. Peer ranges and public APIs are unchanged.

  The icon-set bumps change the drawing of 46 existing icons, most of them by
  small corrections from the upstream sets; compare any you rely on: `bolt`,
  `brainCircuit`, `calendar`, `calendarCheck`, `calendarClock`, `circleCheck`,
  `cloudDownload`, `cloudUpload`, `contactless`, `creditCard`, `dollarSign`,
  `driversLicense`, `ghost`, `help`, `idCard`, `key`, `link`, `live`,
  `navigation`, `route`, `send`, `ship`, `shoppingCart`, `smartphone`,
  `sunrise`, `sunset`, `suspension`, `verified`, `volumeX`, the twelve
  `rocket…` and `rocket2…` icons, and the `docker`, `netlify`, `python`,
  `shortcut` and `threads` logos.

- a9b2787: The theme pieces are rebuilt on the theme controller in `@ship-it-ui/ui`, so there is one
  implementation, and light, dark and system all work in a Next.js app. Every export keeps its name.
  The cookie keeps its name and its attributes, so a stored choice is still read. It needs the
  release of `@ship-it-ui/ui` that adds `@ship-it-ui/ui/theme`. See
  [Next.js](https://ship-it-ops.github.io/ship-it-design/get-started/next/#light-dark-and-system).

  What an existing app will notice:

  - **The inline script's text is new.** `ThemeBootstrap` now emits the controller's script,
    `themeScript({ storage: 'cookie' })` from `@ship-it-ui/ui/theme`. If your Content-Security-Policy
    allows the script by its hash, the hash changes: compute it from that call. `buildBootstrapScript()`
    returns the same text.
  - **A stored `system` is honoured.** The script resolves it from the reader's system theme before
    the first paint. Before, it showed dark.
  - **Dark is written as `data-theme="dark"`.** The old script removed the attribute for dark, and
    left `<html>` alone when there was no cookie. The new one always writes `light` or `dark`. The
    styles are the same. Code that tests for a missing attribute must test for `dark` instead.
  - **Put `suppressHydrationWarning` on `<html>`.** With no cookie the script writes
    `data-theme="dark"` where the server rendered no attribute, and React reports that in
    development. A layout that seeds `data-theme` from `getThemeFromCookies` no longer gets a report
    for a stored `dark`, which the old script caused by removing the attribute.
  - The script sets `window.__shipItThemeScript` to the options it was built with, which the
    controller checks in development.

  `ThemeToggle` now sets the mode through the page's theme controller and writes no cookie of its
  own. With a controller that stores the mode elsewhere, under another name or in `localStorage`, it
  no longer writes a `ship-it-theme` cookie beside it. On a page with no controller, the first click
  makes one for the `ship-it-theme` cookie, so the choice is stored as before. From then on `useTheme`
  on that page stores its choice too, and dark is written as `data-theme="dark"`.

  `ThemeBootstrap` takes the controller's options as props: `defaultMode` and `storageKey`, and
  `storage`, which may only be `'cookie'`. `buildBootstrapScript` takes the same options. A bad
  option throws a `TypeError`. The type `ThemeBootstrapProps` is exported.

  `getThemeFromCookies`, `parseThemeCookie` and `readThemeCookie` still return `'light'`, `'dark'` or
  `undefined`. A stored `system` gives `undefined`: the server cannot know the reader's system
  theme. An app that offers System renders no `data-theme` on `<html>` from the server, because React
  would remove the attribute on a later render once the stored mode is `system`.

- a9b2787: Component text sizes now read the type scale (`text-caption`, `text-body-sm`,
  `text-body` and the other steps) instead of a pixel size written into the
  class, so a `typography.fontSize` override in `ship-it.config.ts` reaches them.
  A pixel size is left only on an icon or glyph, or where the scale has no step
  of that size.

  Rendering is unchanged, except that six small uppercase section labels are now
  10px instead of 9px, matching the other labels of that kind: the group label in
  `Sidebar`, the group heading in `CommandPalette`, the breakdown caption in
  `HealthScore`, the heading in `GraphLegend` and the two section headings in
  `GraphInspector`.

- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
  - @ship-it-ui/ui@0.0.22

## 0.0.19

### Patch Changes

- 035d1c5: Dependency refresh from the June/July dependabot batches: runtime bumps
  (@radix-ui/\* incl. slider 1.4.1, @xyflow/react 12.11.0) plus security
  overrides (undici, vite, esbuild, @babel/core, js-yaml) and tooling
  updates (vitest 3.2.6, shiki 4.2.0). No API changes.
- Updated dependencies [035d1c5]
  - @ship-it-ui/ui@0.0.21

## 0.0.18

### Patch Changes

- Updated dependencies [2f70665]
- Updated dependencies [2f70665]
  - @ship-it-ui/ui@0.0.20

## 0.0.17

### Patch Changes

- 52af924: Export `buildMetadata` (and `BuildMetadataInput`) from `@ship-it-ui/next/server`.

  Its only use is a Server Component's `export const metadata`, but the root
  barrel carries a hoisted `'use client'` directive, so importing `buildMetadata`
  from `@ship-it-ui/next` made it a client-reference proxy that threw at runtime.
  It is a pure function, so it now lives on the server entry too (and stays on the
  root barrel for back-compat). A regression test asserts the built `dist/server.*`
  bundles carry no `'use client'` directive.

- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
  - @ship-it-ui/ui@0.0.19

## 0.0.16

### Patch Changes

- Updated dependencies [bae6568]
  - @ship-it-ui/ui@0.0.18

## 0.0.15

### Patch Changes

- @ship-it-ui/ui@0.0.17

## 0.0.14

### Patch Changes

- Updated dependencies [9c8a7e8]
  - @ship-it-ui/ui@0.0.16

## 0.0.13

### Patch Changes

- 61b814b: Add shared structured-data + Next.js metadata infrastructure to unblock
  SEO/AI-readability work across the design system.
  - `@ship-it-ui/ui` now exports a `<JsonLd>` component that wraps the
    `JSON.stringify(...).replace(/</g, '\\u003c')` + `dangerouslySetInnerHTML`
    recipe used by `ComparisonTable`. Refactored `ComparisonTable` to use it
    (output is byte-identical). Future components emitting schema.org JSON-LD
    should use `<JsonLd data={…} />` instead of re-implementing the escape.
  - `@ship-it-ui/next` now exports a `buildMetadata({ title, description, url,
ogImage, twitterHandle, siteName, locale, noIndex })` helper that returns
    a Next.js `Metadata` object with title/description/openGraph/twitter/
    alternates.canonical/robots populated. Drop-in for `page.tsx` / `layout.tsx`.

- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
  - @ship-it-ui/ui@0.0.15

## 0.0.12

### Patch Changes

- 19b6dbd: Bump dev dependencies via dependabot patches group (#79):
  - `react` / `react-dom` 19.2.6 → 19.2.7 (fixes a `FormData`-entries
    regression introduced in 19.2.6's Server Actions; also backported in
    `next@16.2.7` as "Don't drop FormData entries").
  - `@types/react` 19.2.15 → 19.2.16.
  - `@iconify-json/simple-icons` 1.2.84 → 1.2.85 (icons only).

  Dev-only bumps; published tarballs are functionally unchanged. Five of
  these packages (cytoscape, graph-editor, map, next, shipit) would
  patch-cascade alongside `@ship-it-ui/ui` regardless per
  `updateInternalDependencies`; the explicit entry exists so the
  changeset-required gate sees coverage for the bundled dependabot patch
  group, and so `icons` (which isn't a ui-dependent and wouldn't cascade)
  picks up the upstream alignment.

- Updated dependencies [19b6dbd]
- Updated dependencies [19b6dbd]
  - @ship-it-ui/ui@0.0.14

## 0.0.11

### Patch Changes

- Updated dependencies [a8ebcce]
- Updated dependencies [a8ebcce]
- Updated dependencies [a8ebcce]
  - @ship-it-ui/ui@0.0.13

## 0.0.10

### Patch Changes

- Updated dependencies [206fa53]
- Updated dependencies [206fa53]
  - @ship-it-ui/ui@0.0.12

## 0.0.9

### Patch Changes

- Updated dependencies [a793daa]
  - @ship-it-ui/ui@0.0.11

## 0.0.8

### Patch Changes

- 1ba01f1: Next.js 16 baseline for the App Router helper.
  - Peer range tightened: `next ^15.0.0 || ^16.0.0` (was `^14.0.0 || ^15.0.0`)
    and `react ^19.0.0` (was `^18.0.0 || ^19.0.0`). Drops Next 14 and React 18
    from the supported matrix.
  - No runtime API changes. `<ThemeBootstrap />`, `<ThemeToggle />`, and
    `getThemeFromCookies` keep their existing signatures. The framework-
    agnostic `CookieGetter` is satisfied by an awaited `cookies()` call in
    Next 16, same as in 15:

    ```ts
    import { cookies } from 'next/headers';
    import { getThemeFromCookies } from '@ship-it-ui/next/server';
    const theme = getThemeFromCookies(await cookies());
    ```

  - Docs refreshed in `apps/docs-site/app/(docs)/get-started/next/page.mdx`
    with a "Cache Components opt-in" recipe for runtime consumers (wrap the
    cookie lookup in `'use cache'` + `cacheTag('theme')` and invalidate from
    the toggle's server action). Static-export consumers — including the docs
    site itself — keep the existing dual cookie + `localStorage` bootstrap
    and ignore the recipe.

- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
  - @ship-it-ui/ui@0.0.10

## 0.0.7

### Patch Changes

- 66be20b: Fix several long-standing act() warnings and Radix a11y dev-mode warnings
  surfaced by tests:
  - `Dialog` / `AlertDialog` / `WizardDialog` now explicitly pass
    `aria-describedby={undefined}` when no `description` is supplied, so
    Radix's dev-mode check sees the intentional opt-out instead of warning.
    `WizardDialog` additionally renders a visually-hidden fallback `<Title>`
    when no `title` prop is given, so the Dialog contract is always met.
  - `useTheme` now flags self-initiated `data-theme` mutations so the
    internal `MutationObserver` skips the change instead of firing a
    redundant `setState` outside `act()` after the click handler returns.
  - `Tree`'s active-item move now uses `flushSync` to commit the state
    update before focusing the new tab stop, replacing a `queueMicrotask`
    that resolved outside `act()` in tests.
  - Test setup: `@ship-it-ui/next` now polyfills `ResizeObserver` for
    jsdom (Radix `useSize` needs it), and `@ship-it-ui/ui` filters the
    upstream `ToastAnnounce` act warning that fires from Radix's own
    1-second setTimeout.

- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
  - @ship-it-ui/ui@0.0.9

## 0.0.6

### Patch Changes

- Updated dependencies [e2b569e]
  - @ship-it-ui/ui@0.0.8

## 0.0.5

### Patch Changes

- Updated dependencies [9da43f1]
  - @ship-it-ui/ui@0.0.7

## 0.0.4

### Patch Changes

- Updated dependencies [0318497]
  - @ship-it-ui/ui@0.0.6

## 0.0.3

### Patch Changes

- 40c58e6: Add a `@ship-it-ui/next/server` subpath export for App Router server
  imports.

  The root entry (`@ship-it-ui/next`) bundles `<ThemeBootstrap>` +
  `<ThemeToggle>` alongside the cookie helpers. Because `<ThemeToggle>`
  carries a `'use client'` directive and `tsup`'s
  `preserveDirectivesPlugin` hoists it to the bundle root, importing
  `getThemeFromCookies` from a server `layout.tsx` returned a client
  reference proxy — calling it threw `getThemeFromCookies is not a
function`.

  The new `/server` entry re-exports only `getThemeFromCookies`,
  `parseThemeCookie`, `THEME_COOKIE_NAME`, `THEME_COOKIE_MAX_AGE`, and the
  `CookieGetter` type. It has no `'use client'`, so server layouts can
  import it directly:

  ```ts
  import { ThemeBootstrap } from '@ship-it-ui/next';
  import { getThemeFromCookies } from '@ship-it-ui/next/server';
  ```

  The root entry still re-exports the cookie helpers for backwards
  compatibility with non-Next consumers; only App Router server code needs
  the new subpath. Docs example updated.

- Updated dependencies [40c58e6]
  - @ship-it-ui/ui@0.0.5

## 0.0.2

### Patch Changes

- 01246b3: **New package: `@ship-it-ui/next`.** App Router-aware helpers for Next.js
  consumers of the design system. Three exports, plus a small set of cookie
  utilities:
  - **`<ThemeBootstrap />`** — synchronous inline `<script>` rendered in your
    root layout's `<head>`. Reads the `ship-it-theme` cookie before first paint
    and sets `<html data-theme>` accordingly, killing the dark→light flash for
    light-theme users.
  - **`getThemeFromCookies(cookies())`** — server helper that reads the App
    Router `cookies()` store and returns the stored theme (`'dark'`, `'light'`,
    or `undefined`). Use the return value to seed `data-theme` on `<html>` for
    the very first server-rendered frame.
  - **`<ThemeToggle />`** — token-styled `Switch` bound to the active theme.
    Reuses the shared `useTheme` hook from `@ship-it-ui/ui` for client state and
    writes the cookie so the next request's `ThemeBootstrap` can render the
    correct theme synchronously.

  Also exported: `parseThemeCookie`, `readThemeCookie`, `writeThemeCookie`,
  `buildBootstrapScript`, `THEME_COOKIE_NAME`, `THEME_COOKIE_MAX_AGE`,
  `CookieGetter`. `next` is an optional peer dependency — the package works in
  plain React apps that adopt the same cookie convention.

- Updated dependencies [01246b3]
- Updated dependencies [01246b3]
  - @ship-it-ui/ui@0.0.4

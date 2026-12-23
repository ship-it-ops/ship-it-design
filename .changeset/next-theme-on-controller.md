---
'@ship-it-ui/next': patch
---

The theme pieces are rebuilt on the theme controller in `@ship-it-ui/ui`, so there is one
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

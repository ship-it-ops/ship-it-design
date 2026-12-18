---
'@ship-it-ui/ui': patch
---

Adds a theme controller. People can choose a light theme, a dark theme or the theme their system
uses: the modes `light`, `dark` and `system`. The choice is stored in `localStorage` or in a
cookie. A small inline script sets it on `<html>` before the first paint, so the wrong theme never
flashes. See
[Theme modes](https://ship-it-ops.github.io/ship-it-design/get-started/theme-modes/).

- `createThemeController`, `getThemeController` and `themeScript` come from the new entry
  `@ship-it-ui/ui/theme`, not from the root. It has no React, so server code, build scripts and
  plain pages can import it.
- The same entry exports the rules for code that reads or writes the theme cookie itself:
  `DEFAULT_THEME_STORAGE_KEY` (`'ship-it-theme'`), `THEME_COOKIE_MAX_AGE` (one year, in seconds),
  `THEME_COOKIE_ATTRIBUTES` (the text the cookie is written with), `parseThemeMode` (a stored
  value as `'light'`, `'dark'`, `'system'` or `undefined`) and `readCookieValue` (one cookie's
  value from a `document.cookie` string). `@ship-it-ui/next` builds its cookie helpers from them.
- `ThemeScript` renders the script in the `<head>` of server-rendered HTML. It takes a `nonce`.
- `useThemeMode` returns the chosen mode, the theme on `<html>` and a `setMode`.
- `ThemeModeControl` is a segmented control with Light, Dark and System. Its `onModeChange` runs
  once the controller has stored the choice, and not at all on a page with no controller.
- `MenuRadioItem` is a radio item for dropdown menus, such as a menu of themes.
- These come from `@ship-it-ui/ui`, with the types `ThemeMode`, `ThemeStorage`,
  `ThemeControllerOptions`, `ThemeSnapshot` and `ThemeController`.
- `destroy()` removes the controller, so the next test makes a new one. It is for test suites.
- `syncThemeColor({ light, dark })`, from `@ship-it-ui/ui/theme`, keeps
  `<meta name="theme-color">` in step with the theme on `<html>`, and returns a function that
  stops it. See
  [Theme modes](https://ship-it-ops.github.io/ship-it-design/get-started/theme-modes/#keep-theme-color-in-step).

Other open tabs follow a change: at once with `storage: 'cookie'`, where the browser has
`BroadcastChannel`, and through the `storage` event with `localStorage`. The controller tells
every subscriber of a change, even when one of them throws; the first error is then thrown to the
code that made the change, such as `start()` or `setMode`.

While the page has a controller, started or not, `useTheme` goes through it. `setTheme` and
`toggle` store the choice, and dark is written as `data-theme="dark"` instead of no attribute. The
styles are the same. Code that reads the attribute now sees `dark`: the move menu of
`@ship-it-ui/boards`, for example, gets `data-theme="dark"`. Apps without a controller see no
change.

`useTheme` no longer misses an outside change of `data-theme` after `setTheme('dark')`.

The script's text is new. If your Content-Security-Policy allows it by its hash, compute the hash
from `themeScript(options)`. A release that changes the text will say so in its changelog.

In forced colours, `SegmentedControl` now shows its checked item, and keyboard focus on any item,
the checked one included; a highlighted dropdown menu item shows an outline.

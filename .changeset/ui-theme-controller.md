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
- `ThemeScript` renders the script in the `<head>` of server-rendered HTML. It takes a `nonce`.
- `useThemeMode` returns the chosen mode, the theme on `<html>` and a `setMode`.
- `ThemeModeControl` is a segmented control with Light, Dark and System. Its `onModeChange` runs
  once the controller has stored the choice, and not at all on a page with no controller.
- `MenuRadioItem` is a radio item for dropdown menus, such as a menu of themes.
- These come from `@ship-it-ui/ui`, with the types `ThemeMode`, `ThemeStorage`,
  `ThemeControllerOptions`, `ThemeSnapshot` and `ThemeController`.
- `destroy()` removes the controller, so the next test makes a new one. It is for test suites.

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

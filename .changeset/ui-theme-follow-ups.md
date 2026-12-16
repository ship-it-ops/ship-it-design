---
'@ship-it-ui/ui': patch
---

The theme controller tells every subscriber of a change, even when one of them throws. Before,
the subscribers after the one that threw were not told until the next change. The first error
is still thrown to the code that made the change, such as `start()` or `setMode`.

With `storage: 'cookie'`, other open tabs now follow a change at once, where the browser has
`BroadcastChannel`. Before, they showed it on their next load. With `localStorage` nothing
changes.

`syncThemeColor({ light, dark })`, from `@ship-it-ui/ui/theme`, keeps
`<meta name="theme-color">` in step with the theme on `<html>`. It returns a function that stops
it. See
[Theme modes](https://ship-it-ops.github.io/ship-it-design/get-started/theme-modes/#keep-theme-color-in-step).

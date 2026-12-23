---
type: decision
status: active
created: 2026-12-17
updated: 2026-12-17
summary: 'ThemeBootstrap emits themeScript({storage: cookie}) from @ship-it-ui/ui/theme, and the cookie name, attributes and parsing live only there. Never keep a second copy of them in next. A server renders no data-theme for an…'
paths: [packages/next/src/*, packages/ui/src/theme/*, packages/ui/src/theme.ts]
---

# The theme pieces of `@ship-it-ui/next` are built on the ui theme controller

## Context

The plan [[framework-free-theme-controller]] added a theme controller with
three modes (light, dark, system) in `@ship-it-ui/ui/theme` and left
`@ship-it-ui/next` as it was. That was the building agent's call, not the
maintainer's. It left two stacks: `ThemeBootstrap` had its own inline script
that knew only light and dark, `theme-cookie.ts` kept its own copy of the
cookie's name and attributes, and a stored `system` showed dark under
`ThemeBootstrap` in the first release that offered three modes. An audit of
the branch on 2026-12-17 put this to the maintainer.

## Decision

The maintainer, 2026-12-17: "Go ahead and rebuild". Built the same day:

- `ThemeBootstrap` and `buildBootstrapScript` return
  `themeScript({ storage: 'cookie', … })` from `@ship-it-ui/ui/theme`. They
  take the controller's options (`storageKey`, `defaultMode`); any storage
  but `'cookie'` is refused.
- The cookie's name, lifetime, attributes and the parsing of a stored mode
  are exported from `@ship-it-ui/ui/theme` (`DEFAULT_THEME_STORAGE_KEY`,
  `THEME_COOKIE_MAX_AGE`, `THEME_COOKIE_ATTRIBUTES`, `parseThemeMode`,
  `readCookieValue`) and imported by `packages/next/src/theme-cookie.ts`,
  which holds no literal copy.
- `ThemeToggle` sets the mode through the page's controller and writes no
  cookie of its own. With no controller on the page, its first click makes
  one for the cookie with the default options.
- `getThemeFromCookies`, `parseThemeCookie` and `readThemeCookie` still
  answer `'light'`, `'dark'` or `undefined`. A stored `system` is
  `undefined`: a server cannot see the reader's system theme.

## Alternatives Considered

- Leave `next` two-mode and document the gap (what the plan built). Rejected
  by the maintainer: the first release with three modes would show dark for a
  reader who chose System on a light device.
- Seed `data-theme` from the server for a stored `system` by guessing. Tests
  against React 19 showed why not: an attribute React has rendered is React's
  to remove, so once the stored mode is `system` and a later render has no
  theme to give, React removes the value the script set and the page goes
  dark. An app that offers System therefore renders no `data-theme` on
  `<html>` from the server at all, and puts `suppressHydrationWarning` on it.

## Consequences

- The inline script's text changed, so a page that allows it by a
  Content-Security-Policy hash needs the new hash. `.changeset/next-theme-on-controller.md`
  says so, with the other things a two-mode app will notice: dark is written
  as `data-theme="dark"` instead of no attribute, and `<html>` needs
  `suppressHydrationWarning`.
- `ThemeToggle`'s fallback controller uses the default options. An app that
  passes options to `ThemeBootstrap` must make its own controller with the
  same options, or the toggle stores under the default name.
- Not run by anyone: a real Next.js app with cookie storage and a
  Content-Security-Policy nonce. `ThemeBootstrap` takes no `nonce`; the docs
  point to `ThemeScript` for that.

## Revisit Triggers

- A consumer needs a nonce on `ThemeBootstrap`.
- A consumer passes options to `ThemeBootstrap` and uses `ThemeToggle`
  without a controller of its own.

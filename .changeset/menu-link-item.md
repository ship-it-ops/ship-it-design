---
'@ship-it-ui/ui': patch
---

Adds `MenuLinkItem`, a menu item that is a link, for menus that hold pages as well as actions, such
as "Profile" and "Settings" in an account menu. It takes an `href` and renders through the app's
`LinkProvider`, so the app's router follows it; Enter or a click follows it and closes the menu. It
shows an `icon` and a `trailing` hint as `MenuItem` does, and is named by its label alone. A
`disabled` one keeps its `href`, is marked `aria-disabled` and cancels its own click, so the app's
link component must not navigate when a click's default is prevented. An enabled one leaves a click
with a modifier key held to the browser, so that a click with Control held, for example, opens the
page in a new tab.

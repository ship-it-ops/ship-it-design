---
'@ship-it-ui/ui': patch
---

Adds `SkipLink`, a link that lets a keyboard user jump past the navigation to
the page's main content. Put it first in the page. It is hidden until it has
focus, and then shows fixed at the top start of the window, above a sticky
header. A click or Enter moves focus to the element whose id is in `href`
(`#main-content` by default) without changing the address, so the browser's
history and a router that reads the hash are left alone. A target with no
`tabIndex` gets `tabindex="-1"` until it loses focus. `children` replaces the
"Skip to content" label. A click with a modifier key held is left to the
browser.

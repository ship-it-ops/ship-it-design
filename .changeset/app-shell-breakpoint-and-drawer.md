---
'@ship-it-ui/ui': patch
---

`AppShell` takes three new props. `collapseBelow` (`'sm'`, `'md'` or `'lg'`, default `'md'`) sets the width below which the bar and the drawer replace the rail. `mainClassName` adds classes to `<main>`. `currentPath` takes the address of the current page and closes the phone drawer when it changes, for a navigation that did not start from a link in the drawer. If you give the document a `scroll-padding-top` for the bar, use the same width there as in `collapseBelow`.

Behaviour change: the phone drawer of `AppShell` closes when the window grows past the breakpoint, where it used to stay open over the rail, and focus moves to the rail. With a controlled `navOpen`, `onNavOpenChange(false)` is called once when this happens. A drawer opened on a window that is already that wide stays open.

The scrolling list of the rail is now positioned, so a visually hidden label inside it cannot widen the page.

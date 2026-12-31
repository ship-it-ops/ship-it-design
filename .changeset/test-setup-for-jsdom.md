---
'@ship-it-ui/ui': patch
---

Tests of an app that uses these components no longer need their own stubs for jsdom. Add `@ship-it-ui/ui/test-setup` to `setupFiles` in vitest or jest. It adds `ResizeObserver`, `IntersectionObserver`, `matchMedia`, and the scroll and pointer capture methods of elements, each only where it is missing, and none in a test without a `window`. It also stops the false `blur` of the window that jsdom 30.1.0 sends, which closes menus and lists. List it after a setup file of your own that adds one of these only when it is missing. It has no dependencies, does not clean up after a test, and adds no matchers.

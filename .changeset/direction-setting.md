---
'@ship-it-ui/ui': patch
---

`DirectionProvider` and `useDirection` are new: one setting for the reading direction. The library reads `dir` on `<html>`, so an app rendered in the browser sets `<html dir="rtl">` and nothing else, and a later change of the attribute is followed. A server cannot read the attribute and renders left-to-right, so a server-rendered right-to-left app wraps itself in `<DirectionProvider dir="rtl">` as well as setting `dir` on `<html>`. The provider tells the components the direction; it does not turn the page, which is what `dir` does. A region that reads the other way takes a provider of its own, inside an element with that `dir`.

`useDirection()` returns `'ltr'` or `'rtl'` for your own components: the `dir` of the nearest provider, else `'rtl'` when `<html>` has `dir="rtl"`, else `'ltr'` (`dir="auto"` counts as left-to-right). Given a direction, `useDirection(dir)` returns it.

The stylesheet declares `--ship-dir`: `1` at the root and under `dir="ltr"`, `-1` under `dir="rtl"`, the nearest attribute winning. It is there for what CSS cannot mirror by itself, such as a glyph or a keyframe. Read it with a fallback: `var(--ship-dir,1)`.

In development the outermost `DirectionProvider` renders one hidden `<span>` before its children, to check the direction around it, and warns in the console when the page is drawn the other way there. A provider whose only child is `<html>` renders no `<span>` and makes no check. A provider for one region goes inside an element that can hold a `<span>`, so not directly inside a table row or a `<select>`. A production build renders no element.

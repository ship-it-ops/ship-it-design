---
'@ship-it-ui/ui': patch
---

The stylesheet defines a `tabs-vertical:` variant for the Tabs vertical layout.
A class such as `tabs-vertical:flex-row` applies when the element's own
`data-tabs-layout` is `vertical`, at any width, or `vertical-sm`, `vertical-md`
or `vertical-lg`, from Tailwind's `sm`, `md` or `lg` width up. It matches the
element that carries the attribute, never a descendant, so a horizontal Tabs
nested in a vertical one keeps its own layout. It is what the Tabs vertical
layout is built on, and no existing styles change.

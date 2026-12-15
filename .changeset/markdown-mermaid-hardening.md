---
'@ship-it-ui/markdown': patch
---

`MermaidDiagram` now refuses, before Mermaid is loaded, a diagram whose text uses CSS that loads
from an address (a `url()`, `src()`, `image()`, `image-set()` or `cross-fade()` call, an `@import`,
or a backslash on a line that defines a style), as it already refused an image shape: Mermaid puts
a `classDef` or `style` into the page as live CSS while it draws, so such an address was fetched
before the drawing was cleaned. A diagram that merely mentions one is refused too; `allowImages`
draws it. The drawing is also cleaned harder: elements inside a label keep no `id` or `name`, so a
label cannot redefine a page-level name; every attribute that may call a loading CSS function is
cleaned, not only one holding `url(`; and the element the drawing is written into is `inert`, so
nothing in a label can take focus. A draw that fails no longer leaves Mermaid's temporary element
in the page, and Mermaid's own drawing on page load is turned off as soon as it is imported.

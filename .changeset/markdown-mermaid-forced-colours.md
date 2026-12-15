---
'@ship-it-ui/markdown': patch
---

`MermaidDiagram` labels can be read in forced colours. A diagram keeps its own colours there, but
most labels are HTML inside a `foreignObject`, where the browser turns forced colours back on: the
label became the system's text colour (black) on the theme's dark node. The drawing area now turns
forced colours off for that element too, so a label keeps the theme's text colour.

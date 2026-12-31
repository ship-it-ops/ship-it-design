---
'@ship-it-ui/markdown': patch
---

`createMermaidFence(options)` makes a renderer for `Markdown`'s `fences` that gives every Mermaid diagram the same props, such as `labels` or `fit`. Call it once, outside any component. The options apply to every fence in the text, so pass `loadMermaid` or `allowImages` only when all the text is trusted. `mermaidFence` works as before.

`MermaidDiagram` takes `fit`: a diagram wider than its box shrinks to the box, down to 0.625 of its natural size, and scrolls sideways in a box narrower than that. It is never enlarged. Without `fit`, a diagram keeps its natural size, as before.

---
'@ship-it-ui/markdown': patch
---

Initial release of `@ship-it-ui/markdown`, an optional package for Markdown. Its components are described in the entries that follow. The package is ES modules only, because its parser is: bundlers handle that as usual, and on Node `import` works while `require('@ship-it-ui/markdown')` needs Node 22.12 or later. It also ships the `mermaid-frame` folder, the sandboxed frame its Mermaid diagrams are drawn in, and the command `ship-it-mermaid-frame`, which copies that frame into an app's static folder. `mermaid`, an optional peer dependency, is needed only to draw diagrams in the page.

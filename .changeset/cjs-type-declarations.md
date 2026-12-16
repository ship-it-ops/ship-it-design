---
'@ship-it-ui/ui': patch
'@ship-it-ui/next': patch
'@ship-it-ui/tokens': patch
'@ship-it-ui/icons': patch
'@ship-it-ui/shipit': patch
'@ship-it-ui/boards': patch
'@ship-it-ui/cytoscape': patch
'@ship-it-ui/graph-editor': patch
'@ship-it-ui/graph-tokens': patch
'@ship-it-ui/map': patch
---

A TypeScript project that `require`s one of these packages now gets the CommonJS type
declarations. Each entry that has a `require` condition names its types inside `import` and
`require`: the `.d.ts` file for `import`, the `.d.cts` file that the build already wrote for
`require`. Before, both read the `.d.ts` file, which TypeScript on `node16` or `nodenext` takes
as an ES module in these `"type": "module"` packages, so a CommonJS consumer got the wrong
module kind (error TS1471 or TS1479). The files each condition loads at run time are unchanged.

---
'@ship-it-ui/ui': patch
---

An app that loads its own fonts can now leave out the 20 font files of the package: import `@ship-it-ui/ui/styles/globals.no-fonts.css` in place of `@ship-it-ui/ui/styles/globals.css`. The rest of the stylesheet is the same. Name your fonts with `typography.fontFamily` in `ship-it.config.ts`. `font-mono` and the three display families have no font file either then, so each falls to the next family in its stack unless your app loads one.

`globals.css` and `globals.base.css` give the same CSS as before.

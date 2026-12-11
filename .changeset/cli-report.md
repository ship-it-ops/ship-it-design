---
'@ship-it-ui/tokens': patch
---

`shipit build-tokens` now says when your `ship-it.config` sets nothing that
needs CSS (`· ship-it.config.ts sets nothing that needs CSS — nothing written`),
where it used to say no config was found. "No config found" now appears only
when there is no config file. Warnings about the config still go to stderr,
now through `console.error` instead of `console.warn`.

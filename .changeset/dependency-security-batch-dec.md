---
'@ship-it-ui/cytoscape': patch
'@ship-it-ui/graph-editor': patch
'@ship-it-ui/graph-tokens': patch
'@ship-it-ui/icons': patch
'@ship-it-ui/map': patch
'@ship-it-ui/next': patch
'@ship-it-ui/shipit': patch
'@ship-it-ui/tokens': patch
'@ship-it-ui/ui': patch
---

Dependency and security refresh: runtime bumps from the dependabot patches
group (@radix-ui/\*, @xyflow/react 12.11.3, @iconify-json/\*), maplibre-gl
5.24.1 (map), and tooling moves to vitest 5.1.2 / @vitest/coverage-v8 5.1.2,
next 16.5 (docs site), vite 6.4.4 and typescript-eslint 8.75. Clears every
open dependabot advisory. Peer ranges and public APIs are unchanged.

The icon-set bumps change the drawing of 46 existing icons, most of them by
small corrections from the upstream sets; compare any you rely on: `bolt`,
`brainCircuit`, `calendar`, `calendarCheck`, `calendarClock`, `circleCheck`,
`cloudDownload`, `cloudUpload`, `contactless`, `creditCard`, `dollarSign`,
`driversLicense`, `ghost`, `help`, `idCard`, `key`, `link`, `live`,
`navigation`, `route`, `send`, `ship`, `shoppingCart`, `smartphone`,
`sunrise`, `sunset`, `suspension`, `verified`, `volumeX`, the twelve
`rocket…` and `rocket2…` icons, and the `docker`, `netlify`, `python`,
`shortcut` and `threads` logos.

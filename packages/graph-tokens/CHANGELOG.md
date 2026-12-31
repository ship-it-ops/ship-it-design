# @ship-it-ui/graph-tokens

## 0.0.5

### Patch Changes

- fe52b16: The package now includes its `CHANGELOG.md`. Every release before 1.0 is a patch, so the changelog, not the version number, says when behaviour changes. The docs page "Upgrading and stability" says how those entries are marked.

## 0.0.4

### Patch Changes

- a9b2787: A TypeScript project that `require`s one of these packages now gets the CommonJS type
  declarations. Each entry that has a `require` condition names its types inside `import` and
  `require`: the `.d.ts` file for `import`, the `.d.cts` file that the build already wrote for
  `require`. Before, both read the `.d.ts` file, which TypeScript on `node16` or `nodenext` takes
  as an ES module in these `"type": "module"` packages, so a CommonJS consumer got the wrong
  module kind (error TS1471 or TS1479). The files each condition loads at run time are unchanged.
- a9b2787: Dependency and security refresh: runtime bumps from the dependabot patches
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

## 0.0.3

### Patch Changes

- 035d1c5: Dependency refresh from the June/July dependabot batches: runtime bumps
  (@radix-ui/\* incl. slider 1.4.1, @xyflow/react 12.11.0) plus security
  overrides (undici, vite, esbuild, @babel/core, js-yaml) and tooling
  updates (vitest 3.2.6, shiki 4.2.0). No API changes.

## 0.0.2

### Patch Changes

- 9da43f1: Extract token-resolution helpers from `@ship-it-ui/cytoscape` into a new shared package `@ship-it-ui/graph-tokens`. The cytoscape package re-exports the same surface (`readThemeTokens`, `resolveCssVar`, `resolveColorReference`, `toSrgb`, `ThemeTokenPalette`) so existing consumers see no behavior change. `resolveEntityColor` stays in `@ship-it-ui/cytoscape` since it bridges to the `@ship-it-ui/shipit` entity-type registry. The new shared package unblocks engine-agnostic graph adapters (`@ship-it-ui/graph-editor`) that need the same token bridge without pulling in Cytoscape.

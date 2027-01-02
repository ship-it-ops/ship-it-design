# @ship-it-ui/graph-editor

## 0.0.19

### Patch Changes

- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
- Updated dependencies [23d91f4]
  - @ship-it-ui/ui@0.0.24
  - @ship-it-ui/shipit@0.0.25

## 0.0.18

### Patch Changes

- fe52b16: The package now includes its `CHANGELOG.md`. Every release before 1.0 is a patch, so the changelog, not the version number, says when behaviour changes. The docs page "Upgrading and stability" says how those entries are marked.
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
- Updated dependencies [fe52b16]
  - @ship-it-ui/ui@0.0.23
  - @ship-it-ui/graph-tokens@0.0.5
  - @ship-it-ui/icons@0.0.17
  - @ship-it-ui/shipit@0.0.24

## 0.0.17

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

- a9b2787: Text-entry controls (Input, SearchInput, Textarea, OTP, NumberInput,
  InlineEdit, Select, PhoneInput, DatePicker, DateRangePicker and Combobox) now
  show focus with the `focus-ring` border colour instead of the accent, so a
  brand that overrides `focusRing` reaches their focus border. `focusRing`
  aliases the accent by default, so nothing changes unless you override it.

  GraphEditor's default "Add node" button now shows a visible `focus-ring` ring on
  keyboard focus; before, its only focus indicator was the faint accent halo.

- a9b2787: Keyboard focus now stays visible in forced colours, such as a high-contrast theme: the base
  stylesheet gives every control that takes keyboard focus, an app's own included, a focus outline
  there, and a control opts out with `forced-colors:!outline-none`. Framed fields show that outline on
  their frame, focus rings that a container used to clip now show in full, and graph-editor nodes and
  the map canvas show keyboard focus. `cn()` now keeps `outline-hidden` when an outline colour follows
  it.
- a9b2787: Components that set their corner radius with a literal now use the radius
  tokens, so a radius override reaches them: Button, IconButton, Pagination,
  SegmentedControl, InlineEdit, ReviewCard, TabBar, GraphNode and the graph
  editor's node shell.

  Visible changes at the default tokens: small and large buttons and icon
  buttons, pagination items and segmented-control items are 1px rounder; the
  inline-edit field is 1px rounder. Everything else keeps its radius.

- a9b2787: Component text sizes now read the type scale (`text-caption`, `text-body-sm`,
  `text-body` and the other steps) instead of a pixel size written into the
  class, so a `typography.fontSize` override in `ship-it.config.ts` reaches them.
  A pixel size is left only on an icon or glyph, or where the scale has no step
  of that size.

  Rendering is unchanged, except that six small uppercase section labels are now
  10px instead of 9px, matching the other labels of that kind: the group label in
  `Sidebar`, the group heading in `CommandPalette`, the breakdown caption in
  `HealthScore`, the heading in `GraphLegend` and the two section headings in
  `GraphInspector`.

- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
  - @ship-it-ui/shipit@0.0.23
  - @ship-it-ui/ui@0.0.22
  - @ship-it-ui/icons@0.0.16
  - @ship-it-ui/graph-tokens@0.0.4

## 0.0.16

### Patch Changes

- 035d1c5: Dependency refresh from the June/July dependabot batches: runtime bumps
  (@radix-ui/\* incl. slider 1.4.1, @xyflow/react 12.11.0) plus security
  overrides (undici, vite, esbuild, @babel/core, js-yaml) and tooling
  updates (vitest 3.2.6, shiki 4.2.0). No API changes.
- Updated dependencies [035d1c5]
- Updated dependencies [035d1c5]
  - @ship-it-ui/graph-tokens@0.0.3
  - @ship-it-ui/shipit@0.0.22
  - @ship-it-ui/ui@0.0.21
  - @ship-it-ui/icons@0.0.15

## 0.0.15

### Patch Changes

- Updated dependencies [2f70665]
- Updated dependencies [2f70665]
  - @ship-it-ui/ui@0.0.20
  - @ship-it-ui/shipit@0.0.21

## 0.0.14

### Patch Changes

- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
  - @ship-it-ui/icons@0.0.14
  - @ship-it-ui/shipit@0.0.20
  - @ship-it-ui/ui@0.0.19

## 0.0.13

### Patch Changes

- Updated dependencies [bae6568]
  - @ship-it-ui/ui@0.0.18
  - @ship-it-ui/shipit@0.0.19

## 0.0.12

### Patch Changes

- Updated dependencies [d4e29e1]
  - @ship-it-ui/icons@0.0.13
  - @ship-it-ui/shipit@0.0.18
  - @ship-it-ui/ui@0.0.17

## 0.0.11

### Patch Changes

- Updated dependencies [9c8a7e8]
  - @ship-it-ui/ui@0.0.16
  - @ship-it-ui/shipit@0.0.17

## 0.0.10

### Patch Changes

- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
  - @ship-it-ui/ui@0.0.15
  - @ship-it-ui/shipit@0.0.16

## 0.0.9

### Patch Changes

- 19b6dbd: Bump dev dependencies via dependabot patches group (#79):
  - `react` / `react-dom` 19.2.6 → 19.2.7 (fixes a `FormData`-entries
    regression introduced in 19.2.6's Server Actions; also backported in
    `next@16.2.7` as "Don't drop FormData entries").
  - `@types/react` 19.2.15 → 19.2.16.
  - `@iconify-json/simple-icons` 1.2.84 → 1.2.85 (icons only).

  Dev-only bumps; published tarballs are functionally unchanged. Five of
  these packages (cytoscape, graph-editor, map, next, shipit) would
  patch-cascade alongside `@ship-it-ui/ui` regardless per
  `updateInternalDependencies`; the explicit entry exists so the
  changeset-required gate sees coverage for the bundled dependabot patch
  group, and so `icons` (which isn't a ui-dependent and wouldn't cascade)
  picks up the upstream alignment.

- Updated dependencies [19b6dbd]
- Updated dependencies [19b6dbd]
- Updated dependencies [19b6dbd]
  - @ship-it-ui/ui@0.0.14
  - @ship-it-ui/icons@0.0.12
  - @ship-it-ui/shipit@0.0.15

## 0.0.8

### Patch Changes

- Updated dependencies [a8ebcce]
- Updated dependencies [a8ebcce]
- Updated dependencies [a8ebcce]
  - @ship-it-ui/ui@0.0.13
  - @ship-it-ui/shipit@0.0.14

## 0.0.7

### Patch Changes

- Updated dependencies [206fa53]
- Updated dependencies [206fa53]
  - @ship-it-ui/ui@0.0.12
  - @ship-it-ui/shipit@0.0.13

## 0.0.6

### Patch Changes

- Updated dependencies [a793daa]
- Updated dependencies [a793daa]
  - @ship-it-ui/ui@0.0.11
  - @ship-it-ui/icons@0.0.11
  - @ship-it-ui/shipit@0.0.12

## 0.0.5

### Patch Changes

- 1ba01f1: React 19 baseline. Peer range tightened to `react ^19.0.0` /
  `react-dom ^19.0.0` (was `^18.0.0 || ^19.0.0`) and dev installs bumped to
  React 19.2. Drops React 18 from the supported matrix — consumers must be on
  React 19 to install.

  `@ship-it-ui/ui` also refreshes every `@radix-ui/react-*` dependency to the
  latest 1.x. Each one now declares explicit React 19 peer support and ships
  the strict-mode / `forwardRef` compat fixes from the Radix 1.x line. No
  Radix v2 migration in this release; only patch-level moves within 1.x.

- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
- Updated dependencies [1ba01f1]
  - @ship-it-ui/icons@0.0.10
  - @ship-it-ui/ui@0.0.10
  - @ship-it-ui/shipit@0.0.11

## 0.0.4

### Patch Changes

- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
  - @ship-it-ui/icons@0.0.9
  - @ship-it-ui/ui@0.0.9
  - @ship-it-ui/shipit@0.0.10

## 0.0.3

### Patch Changes

- Updated dependencies [e2b569e]
- Updated dependencies [e2b569e]
  - @ship-it-ui/icons@0.0.8
  - @ship-it-ui/ui@0.0.8
  - @ship-it-ui/shipit@0.0.9

## 0.0.2

### Patch Changes

- 9da43f1: Add editing behaviors to `<GraphEditorCanvas>`: keyboard handlers (`Delete`/`Backspace` removes selected nodes + edges, arrow keys nudge by 8px, `Shift+Arrow` by 32px, `Esc` clears selection, `⌘Z`/`⌘⇧Z` undo/redo), an internal command-stack history bounded by `historySize` (default 50; 0 disables), a live mini-map that wraps `<GraphMinimap>` from `@ship-it-ui/shipit` and feeds it React Flow's node positions + viewport rectangle, a built-in keyboard-accessible "+ Add" button rendered when no `toolbar` is supplied and `onNodeAdd` is provided, `role="application"` semantics with `tabIndex=0` on the canvas root so it receives keyboard events, and the missing `onNodeDelete` / `onEdgeDelete` events on the public API. Undo / redo also fire the matching consumer event in the reverse direction so persistence layers can keep in sync without polling.
- 9da43f1: Add `@ship-it-ui/graph-editor` — `<GraphEditorCanvas>`, the editing analog of `<GraphCanvas>`. React Flow under the hood; same `elements[]` shape on the input so consumers can swap viewer ↔ editor without reshaping data. Surface: pan/zoom, click-to-select, drag-to-connect, drag-to-move with `onNodeMove`, theme-token sync (reads via `@ship-it-ui/graph-tokens`, paints React Flow's CSS variables on mount + every `data-theme` flip), default node renderer that mirrors `<GraphNode>`'s visual, `renderNode` / `renderEdge` slots, `toolbar` + `inspector` slots, and a round-trip-tested `toFlowElements` / `toCytoscapeElements` adapter. See `add-graph-editor-behaviors` for the editing-behavior layer (keyboard, undo/redo, mini-map, built-in "+ Add" button) that ships alongside.
- 9da43f1: `<GraphEditorCanvas>` no longer imports its own stylesheet. Consumers must now add `import '@ship-it-ui/graph-editor/styles.css';` once at their app entry (`app/layout.tsx` for Next.js, `main.tsx` for Vite, etc.). Library-internal global CSS imports break Next.js's App Router CSS rules, and the explicit pattern also lets consumers control load order against their own theme. The CSS export path is unchanged; tsup ships it as a standalone `dist/styles.css` entry. README + docs updated; existing examples already follow the explicit-import pattern.
- 9da43f1: Strip React Flow's built-in node-default chrome inside `.ship-graph-editor`. RF paints every `default`/`input`/`output`/`group` node with a 150px-wide white box, a 1px border, and 10px padding — which showed up in dark mode as a stark white wrapper around our `<GraphNodeShell>`. The new overrides null out `padding`, `border`, `background`, `width`, `border-radius`, `font-size`, and `text-align` on those classes, so the only visual is the shell. Selection / hover / focus box-shadows are also suppressed so the shell's own selection ring stays the canonical visual. Scope is `.ship-graph-editor` so other React Flow surfaces on the same page (if any) aren't affected.
- Updated dependencies [9da43f1]
- Updated dependencies [9da43f1]
- Updated dependencies [9da43f1]
  - @ship-it-ui/ui@0.0.7
  - @ship-it-ui/graph-tokens@0.0.2
  - @ship-it-ui/icons@0.0.7
  - @ship-it-ui/shipit@0.0.8

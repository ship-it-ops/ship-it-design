# @ship-it-ui/shipit

## 0.0.25

### Patch Changes

- 23d91f4: Behaviour change: on a right-to-left page, `AskBar`, `Citation`, `CopilotMessage`, `ReasoningBlock`, `ToolCallCard`, `ConnectorCard`, `EntityList`, `EntityListRow`, `GraphInspector`, `Footer`, `Testimonial` and `NotifRow` are mirrored. A left-to-right page is unchanged.

  In an `AskBar`, the `⌘↵` hint and the submit button are at the left end of the row below the field.

  The number of an inline `Citation` has its gap on the right, between it and the text it follows.

  In a `CopilotMessage` and a `ToolCallCard`, the gap beside the streaming caret is on its right, between it and the text it follows. The status of a `ToolCallCard` is at the left end of its header.

  In a `ReasoningBlock`, the `duration` is at the left end of the header, the marker of a closed block points left, the steps are indented from the right, under the heading, and the gap after a step number is on its left.

  In a `ConnectorCard` and an `EntityListRow`, the text is aligned to the right, and the padding beside the `actions` is on their left, towards the edge.

  The caret of a closed collapsible `EntityList` points left.

  In a `GraphInspector`, the `entityId` is at the left end of the header.

  In a `Footer` with `align="split"`, which is the default, the link columns and the `closing` line are pushed to the left end of their rows.

  In a `Testimonial`, the author and the `role` are aligned to the right, beside the avatar.

  In a `NotifRow` with `onClick`, the text is aligned to the right.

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

## 0.0.24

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
  - @ship-it-ui/icons@0.0.17

## 0.0.23

### Patch Changes

- a9b2787: Accent-coloured text is one step stronger. Text that was set in the accent
  colour (citation markers, the copilot eyebrow and avatar, reasoning step
  numbers, suggestion and AskBar glyphs, medium confidence, the `accent` entity
  tone, pricing and marketing marks) now uses `text-accent-text`, so it stays
  readable on every surface. Accent fills, borders and graph strokes are
  unchanged.

  The AskBar's text field now shows focus with the `focus-ring` border colour
  instead of the accent, so a brand's focus colour reaches it.

- a9b2787: A TypeScript project that `require`s one of these packages now gets the CommonJS type
  declarations. Each entry that has a `require` condition names its types inside `import` and
  `require`: the `.d.ts` file for `import`, the `.d.cts` file that the build already wrote for
  `require`. Before, both read the `.d.ts` file, which TypeScript on `node16` or `nodenext` takes
  as an ES module in these `"type": "module"` packages, so a CommonJS consumer got the wrong
  module kind (error TS1471 or TS1479). The files each condition loads at run time are unchanged.
- a9b2787: `DataTable` takes `loading` for rows that are still on their way. While it is
  true the table keeps its header and shows placeholder rows under it, in place of
  its rows and its empty state, even when `data` still holds rows; its select-all
  checkbox is disabled, unchecked and does nothing; and the table has
  `aria-busy="true"`. `loadingRows` sets how many placeholder rows show (default
  5), and `loadingLabel` (default `'Reading your world.'`) is read by assistive
  technology in the first placeholder row: in the selection cell when the table
  is selectable, otherwise in the first column that is not hidden below a
  breakpoint (the first column when every column is). The table does not
  announce loading itself; put it inside a `DataState` for that. A table without
  `loading` is unchanged.

  `EntityTable` passes every `DataTable` prop on, so it takes `loading`,
  `loadingRows` and `loadingLabel` too.

- a9b2787: Density is now a scope. `data-density="touch"` on any element sizes the
  controls inside it for touch; `data-density="auto"` follows the main pointer,
  giving touch sizes on a device whose main pointer is coarse.

  - The `density` prop now sets that scope on the component's element, so it also
    applies to the density-aware controls inside the component.
    `density="comfortable"` opts one component out of a touch scope around it.
  - Select triggers, `NumberInput`, `Radio` and `Pagination`'s page buttons now
    follow the scope.
  - The exported `buttonStyles`, `iconButtonStyles` and `cardStyles` still accept
    `density`, but no longer change their classes for it. A caller that uses them
    directly sets `data-density` on its element instead.
  - The keyboard hints in `SearchInput` and `AskBar` are hidden when the main
    pointer is coarse.
  - `PhoneInput` stays at comfortable size inside a touch scope.
  - `Topbar` no longer defaults `density` to `'comfortable'`: with no prop it
    follows the scope around it. Its touch layout, the 56px page header, still
    applies only with `density="touch"`.
  - A radius or type token overridden in CSS on a region reaches these controls
    only when that region also carries `data-density`.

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

- a9b2787: Keyboard focus now stays visible in forced colours, such as a high-contrast theme: the base
  stylesheet gives every control that takes keyboard focus, an app's own included, a focus outline
  there, and a control opts out with `forced-colors:!outline-none`. Framed fields show that outline on
  their frame, focus rings that a container used to clip now show in full, and graph-editor nodes and
  the map canvas show keyboard focus. `cn()` now keeps `outline-hidden` when an outline colour follows
  it.
- a9b2787: `IconGlyph` and `DynamicIconGlyph` no longer set an inline `color`, so a
  colour class on the icon itself (`<IconGlyph className="text-rating" />`)
  takes effect.

  Change in behaviour: an icon given a colour class now shows that colour, where
  before it kept the colour of the surrounding text. An icon with no colour class
  looks the same, since it still inherits the text colour, and a `style={{ color }}`
  passed to the icon still applies.

  These icons now show the colour their class names:

  - `@ship-it-ui/ui`
    - The stars of a read-only `Rating`: empty stars are the dim rating colour,
      where before they were the text colour, with or without a custom `color`.
      Filled stars are the rating colour, where before they were the text
      colour; with a custom `color` they show that colour, as before.
    - The rating star in `ListingCard` and in `ListingDetail`.
    - The chevron and the leading icon of an `AccordionTrigger`: both dim, and
      they no longer follow the trigger's hover colour.
    - The calendar icon in the `DateRangePicker` trigger: dim with no range
      chosen, accent once one is.
  - `@ship-it-ui/shipit`
    - The chevron in `EntityList`.
    - The entity type glyph in the `entityColumn()` column of `EntityTable` and
      in `EntityListRow`, which now shows the entity type's colour.

- a9b2787: Components that set their corner radius with a literal now use the radius
  tokens, so a radius override reaches them: Button, IconButton, Pagination,
  SegmentedControl, InlineEdit, ReviewCard, TabBar, GraphNode and the graph
  editor's node shell.

  Visible changes at the default tokens: small and large buttons and icon
  buttons, pagination items and segmented-control items are 1px rounder; the
  inline-edit field is 1px rounder. Everything else keeps its radius.

- a9b2787: `Footer` column links and `NotifRow` rows with an `href` now render through
  `Anchor`. Under a `LinkProvider`, internal links navigate through the app's
  client-side router instead of reloading the page; links with
  `target="_blank"` stay plain anchors and keep their `rel`. Without a provider
  nothing changes.
- a9b2787: Status-coloured words now read the status text roles (`text-ok-text`, `text-warn-text`, `text-err-text`) instead of the base roles. This covers field and inline-edit error messages, the required-field asterisk, `Badge`'s `ok`, `warn` and `err` variants, `StatCard` and `HealthScore` trend figures, a failed `FileChip`'s caption, destructive menu items in `DropdownMenu`, `ContextMenu` and `Menubar`, the `ok` and `warn` flags of `ListingCard` and `ListingDetail`, `ConfidenceIndicator`'s tier label and `EntityCard`'s stat values. With the default colours, success and warning text is slightly darker in the light theme.

  The text roles have their own default values and do not follow the base roles: a config that overrides `ok`, `warn` or `err` for a theme should set `okText`, `warnText` or `errText` too, or those words keep the default colour. `shipit build-tokens` now warns when it does not.

  Icons and dots are unchanged: the status icons in `Alert` and `Toast`, `StatusDot`'s dot and pulse ring, `EmptyState`'s icon plate, `ComparisonTable`'s yes and no icons and `ListingCard`'s favourite heart keep the base roles.

  The built-in entity types' `toneClass` values changed accordingly: `deployment` is now `text-ok-text`, `incident` `text-err-text` and `ticket` `text-warn-text`.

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

- a9b2787: Fix two styling bugs that affected every overlay and every focusable control.

  **Named z-index layers now generate CSS.** `z-modal`, `z-popover`, `z-toast`,
  `z-tooltip`, `z-overlay`, `z-dropdown`, `z-sticky`, `z-raised` and `z-base` were
  declared as `@theme` keys, which Tailwind v4 ignores for z-index, so the 25
  places that use them compiled to nothing and overlays stacked by document order.
  They are now real utilities reading the `--z-*` tokens. Toasts and tooltips sit
  above modals, and popovers above the dialog that opens them, regardless of where
  they mount. A modal's scrim now shares the `modal` layer with its panel (the `ListingDetail`
  overlay moved from `overlay` to `modal` for this), and
  `Lightbox` moved from `z-50` onto that layer, so a second modal still covers the
  first.

  **Focus rings meet 3:1 contrast.** The ring used `accent-dim` (the accent at
  about 12% opacity), which measured 1.1–1.3:1 against the page. A new
  `focusRing` colour token (`--color-focus-ring`, `ring-focus-ring`) defaults to
  the accent and measures at least 5.9:1 on `bg`, `panel` and `panel-2` in both
  themes at any accent hue. 47 controls and the base `:focus-visible` outline use
  it. Text-entry controls whose border turns accent on focus keep the soft halo.
  `focusRing` can be overridden in `ship-it.config.ts`.

  Focused controls look more prominent than before. If you relied on the faint
  ring, override `focusRing`.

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
  - @ship-it-ui/ui@0.0.22
  - @ship-it-ui/icons@0.0.16

## 0.0.22

### Patch Changes

- 035d1c5: Dependency refresh from the June/July dependabot batches: runtime bumps
  (@radix-ui/\* incl. slider 1.4.1, @xyflow/react 12.11.0) plus security
  overrides (undici, vite, esbuild, @babel/core, js-yaml) and tooling
  updates (vitest 3.2.6, shiki 4.2.0). No API changes.
- Updated dependencies [035d1c5]
- Updated dependencies [035d1c5]
  - @ship-it-ui/ui@0.0.21
  - @ship-it-ui/icons@0.0.15

## 0.0.21

### Patch Changes

- Updated dependencies [2f70665]
- Updated dependencies [2f70665]
  - @ship-it-ui/ui@0.0.20

## 0.0.20

### Patch Changes

- 52af924: Footer: two additive, non-breaking enhancements.
  - `FooterLink` now accepts optional `target` and `rel`. External links can set
    `target="_blank"`; when `rel` is omitted and `target === '_blank'`, `rel`
    defaults to `"noopener noreferrer"` for security best practice.
  - New `align?: 'split' | 'center'` prop on `Footer`. Default `'split'` is
    byte-identical to today's layout (link columns and closing pushed right via
    `ml-auto`); `'center'` centers the link-columns group and the closing line.

  Both changes default to existing behavior, so all current consumers are
  unchanged.

- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
- Updated dependencies [52af924]
  - @ship-it-ui/icons@0.0.14
  - @ship-it-ui/ui@0.0.19

## 0.0.19

### Patch Changes

- Updated dependencies [bae6568]
  - @ship-it-ui/ui@0.0.18

## 0.0.18

### Patch Changes

- Updated dependencies [d4e29e1]
  - @ship-it-ui/icons@0.0.13
  - @ship-it-ui/ui@0.0.17

## 0.0.17

### Patch Changes

- Updated dependencies [9c8a7e8]
  - @ship-it-ui/ui@0.0.16

## 0.0.16

### Patch Changes

- 61b814b: Emit schema.org JSON-LD from 7 high-value components — consumers get
  crawlable / AI-readable structured data for free, with a consistent opt-out
  and security posture across the system.

  Each component grows a `noStructuredData?` prop (suppress emission entirely)
  plus type-specific fields. JSON-LD is skipped automatically when a required
  string field is JSX without a string fallback (rather than rendering JSX into
  JSON). All emitters route through `<JsonLd>` so `</script>` escape is
  load-bearing and unified.
  - **Breadcrumbs** → `BreadcrumbList` (auto-derived from `Crumb` `href` + label).
  - **ReviewCard** → `Review` with author `Person`, rating, body, and optional
    `dateTime` / `itemReviewedName` / `url`. Also renders `<time dateTime>` when
    `dateTime` is supplied.
  - **Testimonial** → `Review` with author `Person`, jobTitle, optional `rating`
    - `itemReviewedName` + `url`.
  - **PricingCard** → `Offer`. Requires `priceCurrency`; parses `priceAmount`
    from the visible `price` string or accepts an explicit number. Cards where
    the price isn't machine-readable (e.g. `"Talk to us"`) skip emission
    unless `priceAmount` is supplied.
  - **ListingCard** / **ListingDetail** → `Accommodation` (default variant) or
    `Product` (spec variant), with `image[]`, `aggregateRating`, optional
    `offers`, and `additionalProperty` from `specs`. Override via `schema?`.
  - **ConnectorCard** → `SoftwareApplication` with `name`, optional
    `applicationCategory` / `url` / `softwareVersion`, and `dateModified` from
    `lastSyncedAt`.

- 61b814b: Semantic-HTML hygiene pass to recover SEO value from components whose
  heading levels, dates, and list structures were hard-coded.
  - New `<Heading as>` helper in `@ship-it-ui/ui` renders the configured
    `h1`–`h6`. Applied as `titleAs?` to **Hero** (default `h1`), **LargeTitle**
    (`h1`), **CTAStrip** (`h2`), **EmptyState** (`h3`), **FeatureGrid**
    (`featureTitleAs`, `h3`), **PricingCard** (`tierAs`, `h3`), and **Topbar**
    (`h1` touch / `h2` desktop). Defaults match the prior visual shape so no
    consumer breaks.
  - New `<DateTime iso>` helper in `@ship-it-ui/ui` wraps a label in
    `<time dateTime="…">`. Applied as `dateTime?: string | Date` to **Timeline**
    events, **TimelineItem**, and **NotifRow**. **ActivityTimeline** auto-emits
    `<time dateTime>` from its existing `at` prop. **ReviewCard** already
    threads `dateTime` from the JSON-LD work in this release.
  - **Footer** column links now render as `<ul role="list"><li>` (was sibling
    divs). New optional `address?` slot renders inside `<address>` for org
    contact info.
  - **Pagination** page buttons now render inside `<ol role="list"><li>` (was
    button siblings). Outer `<nav aria-label="Pagination">` and per-button
    `aria-current="page"` unchanged.

- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
- Updated dependencies [61b814b]
  - @ship-it-ui/ui@0.0.15

## 0.0.15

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

## 0.0.14

### Patch Changes

- Updated dependencies [a8ebcce]
- Updated dependencies [a8ebcce]
- Updated dependencies [a8ebcce]
  - @ship-it-ui/ui@0.0.13

## 0.0.13

### Patch Changes

- Updated dependencies [206fa53]
- Updated dependencies [206fa53]
  - @ship-it-ui/ui@0.0.12

## 0.0.12

### Patch Changes

- Updated dependencies [a793daa]
- Updated dependencies [a793daa]
  - @ship-it-ui/ui@0.0.11
  - @ship-it-ui/icons@0.0.11

## 0.0.11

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

## 0.0.10

### Patch Changes

- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
- Updated dependencies [66be20b]
  - @ship-it-ui/icons@0.0.9
  - @ship-it-ui/ui@0.0.9

## 0.0.9

### Patch Changes

- Updated dependencies [e2b569e]
- Updated dependencies [e2b569e]
  - @ship-it-ui/icons@0.0.8
  - @ship-it-ui/ui@0.0.8

## 0.0.8

### Patch Changes

- Updated dependencies [9da43f1]
- Updated dependencies [9da43f1]
  - @ship-it-ui/ui@0.0.7
  - @ship-it-ui/icons@0.0.7

## 0.0.7

### Patch Changes

- 0318497: Four ShipIt-AI gap-closure additions to the entity/list and AI surfaces:
  - **`actions` slot on `EntityListRow*`.** Trailing action group for rows that
    need a Datadog deeplink, runbook button, source URL, etc. Renders as a
    peer sibling of the row's interactive label region, mirroring the
    `nested-interactive`-safe pattern already used by `ConnectorCard` and
    `OnboardingChecklist`. When `actions` is absent the rendered DOM is
    unchanged from before. Available on `EntityListRow`, `EntityListRowButton`,
    and `EntityListRowDiv`.
  - **New `<EntityList>` container** (folds in the proposed
    `EntityListSection`). Wraps `EntityListRow*` children with a rounded
    border, auto-dividers, and an optional title/subtitle header. Pass
    `collapsible` to render as native `<details>`/`<summary>` for zero-JS
    expand. Keyboard navigation (j/k or arrows) is intentionally not wired
    yet — surface reserved for a follow-up rather than ship a half-built
    version.
  - **`<StalenessChip>` promoted into the AI module** alongside
    `ConfidenceIndicator` as the "data trust" component family. Props:
    `ageSeconds`, `thresholds` (default `[3600, 86400]`), `prefix`, `tooltip`.
    Renders a tier-coloured `Badge` with humanised age ("Updated 3h ago"). The
    pure `formatAge(seconds)` helper is also exported for non-chip uses. When
    `tooltip` is provided the chip is wrapped in the `SimpleTooltip`
    convenience.
  - **`EntityBadge` size pass-through verified.** Adds a regression test
    asserting `size="sm"` reaches the underlying `<Badge>`. No production
    change; documents the contract.

- 0318497: `EntityTypeMeta.iconName` replaces the deprecated `glyph` field. Every
  registered entity type now declares an icon name from `@ship-it-ui/icons`
  (any string — registered names resolve to SVG via `IconGlyph`,
  unregistered ones render as centered SVG text). The six built-ins
  (`service`, `person`, `document`, `deployment`, `incident`, `ticket`) now
  render through `<IconGlyph>` in `EntityBadge`, `EntityListRow`,
  `EntityCard`, `GraphNode`, and `EntityTable.entityColumn`.

  **Removed (breaking for any external consumer that registered custom
  types or read the deprecated maps)**:
  - `EntityTypeMeta.glyph` field — drop unicode chars from custom-type
    registrations; set `iconName` instead. Pass any string — the icons
    package falls back to text rendering for names it doesn't know.
  - `ENTITY_GLYPH` deprecated export.

  **Migration for custom entity types**:

  ```ts
  // Before
  registerEntityType('repository', {
    glyph: '◆',
    label: 'Repository',
    // …
  });

  // After
  registerEntityType('repository', {
    iconName: 'brand', // any name from @ship-it-ui/icons, or any string for text fallback
    label: 'Repository',
    // …
  });
  ```

  Visual: built-in entity types look noticeably crisper at small sizes (no
  more box-drawing characters rendering inconsistently across OS font
  stacks).

- Updated dependencies [0318497]
- Updated dependencies [0318497]
- Updated dependencies [0318497]
  - @ship-it-ui/icons@0.0.6
  - @ship-it-ui/ui@0.0.6

## 0.0.6

### Patch Changes

- Updated dependencies [0796a75]
  - @ship-it-ui/icons@0.0.5

## 0.0.5

### Patch Changes

- 40c58e6: Mobile support — first cut. Brings the Claude Design "Mobile Library" into the
  published packages so apps can build touch-targeted surfaces without forking.

  **Tokens** (`@ship-it-ui/tokens`): adds touch sizing (`--touch-min`, `--row-h`,
  `--tabbar-h`, `--navbar-h`, `--screen-pad`, …), mobile-bumped type scale
  (`--font-size-m-body: 15px`, h1 30px, etc.), and mobile radii
  (`--radius-m-card`, `--radius-m-sheet`, `--radius-m-tab`). All additive — no
  desktop variables changed. Bridged into Tailwind as `h-touch`, `text-m-body`,
  `rounded-m-card`, etc.

  **Primitives** (`@ship-it-ui/ui`): new `density="touch"` prop on Button,
  IconButton, Input, SearchInput, Switch, Checkbox, Card, Chip. Swaps the
  component to 44pt-min dimensions consuming mobile tokens; default remains
  `'comfortable'` so no caller breaks.

  **Patterns** (`@ship-it-ui/ui`): new mobile-only patterns — `TabBar` (5-slot
  bottom nav with optional elevated center action), `LargeTitle` (iOS large
  headline + eyebrow), `PullToRefresh` (controlled visual indicator).
  `Topbar` extended with `back`, `eyebrow`, and `density="touch"` for the
  mobile page-header use case. `Drawer` extended with `side="bottom"` + `handle`
  prop to cover bottom-sheet visuals.

  **Domain** (`@ship-it-ui/shipit`): `density="touch"` on AskBar and
  CopilotMessage. New `NotifRow` composite under
  `packages/shipit/src/notifications/` for the mobile Inbox list (no desktop
  sibling).

  Density on the remaining primitives (FAB, SplitButton, Textarea, Select,
  Radio, OTP, Slider, Toast, Tag, StatusDot, Avatar) and the remaining shipit
  composites (GraphNode, EntityListRow, HealthScore) is deferred to a follow-up.

- Updated dependencies [40c58e6]
  - @ship-it-ui/ui@0.0.5

## 0.0.4

### Patch Changes

- 01246b3: **`EntityType` is now an open string with a runtime registry.** The six
  built-in types — `service`, `person`, `document`, `deployment`, `incident`,
  `ticket` — keep their visuals unchanged. Consumers can now extend the
  vocabulary without a DS PR:

  ```ts
  import { registerEntityTypes } from '@ship-it-ui/shipit';

  registerEntityTypes({
    repository: {
      glyph: '◆',
      label: 'Repository',
      toneClass: 'text-accent',
      toneBg: 'bg-accent-dim',
      colorVar: 'var(--color-accent)',
      badgeVariant: 'accent',
    },
    pipeline: {
      glyph: '⇄',
      label: 'Pipeline',
      toneClass: 'text-ok',
      toneBg: 'bg-panel-2',
      colorVar: 'var(--color-ok)',
      badgeVariant: 'ok',
    },
  });
  ```

  `EntityBadge`, `EntityCard`, `EntityListRow`, `EntityTable`, `GraphNode`, and
  `GraphLegend` now resolve glyph / label / color through the registry — pass a
  registered string for `type` and the visuals match. Unregistered values fall
  back to the `service` visuals and forward a `data-entity-type` attribute for
  CSS hooking.

  New exports: `getEntityTypeMeta`, `registerEntityType`, `registerEntityTypes`,
  `resetEntityTypeRegistry`, `listEntityTypes`, `EntityTypeMeta`,
  `KnownEntityType`, `EntityBadgeVariant`. `listEntityTypes()` returns the
  registry as `[type, meta]` tuples — `@ship-it-ui/cytoscape` consumes it to
  emit one Cytoscape selector per registered type, so registering a custom
  entity type automatically colors the graph node. The legacy
  `ENTITY_GLYPH`/`ENTITY_LABEL`/`ENTITY_TONE_CLASS`/`ENTITY_TONE_BG` records
  remain for the six built-ins and are marked `@deprecated` in favor of
  `getEntityTypeMeta`.

- 01246b3: **`ActivityTimeline` variant alongside `Timeline`.** Typed-event timeline
  with `icon`, `actor` (name + avatar slot), `title`, `at` timestamp, and an
  optional collapsed `payload` preview. Renders relative timestamps via the new
  exported `formatRelative(date, now?)` helper. Pass `relativeNow` for
  deterministic SSR / test output. Reuses the shared marker tones from
  `Timeline`.

  **`ConnectorCard` composite for integration hubs (shipit).** Logo (sourced
  from `@ship-it-ui/icons` connector glyphs) + name + status dot + relative
  last-synced timestamp + summary + actions slot. Status drives the dot tone
  (`connected` → ok, `syncing` → sync + pulse, `error` → err,
  `disconnected` → off). When `onClick` is provided the entire card becomes
  keyboard-focusable (`role="button"`, Enter/Space activate); the card's
  own click and key handlers ignore events that originate inside the
  actions slot (matched via a `data-connector-actions` marker), so nested
  action buttons fire on their own without double-triggering the card.

  The package now lists `@ship-it-ui/icons` as a peer dependency.

- Updated dependencies [01246b3]
- Updated dependencies [01246b3]
- Updated dependencies [01246b3]
  - @ship-it-ui/icons@0.0.4
  - @ship-it-ui/ui@0.0.4

## 0.0.3

### Patch Changes

- 597a705: `PricingCard` gains an optional `priceUnit` prop for per-period suffixes
  (e.g. `/ user / mo`). The unit renders next to the headline price, baseline-
  aligned, and wraps cleanly when the card is narrow.

  The card now also establishes a CSS container, so the price font-size scales
  with the card's own inline-size rather than the viewport. Three cards
  crowded into a narrow column no longer blow out the layout — the price
  steps down to 22px below the `@sm` container breakpoint.

  **Visual change for existing consumers:** the price is now horizontally
  centered within the card (it was previously left-flush in the implicit
  block layout). This pairs better with the new `priceUnit` slot, but if
  your app relied on the previous left alignment you'll need to override the
  inner price container.

- Updated dependencies [597a705]
  - @ship-it-ui/ui@0.0.3

## 0.0.2

### Patch Changes

- 3b7a79a: A repo-wide audit identified ~17 P0 blockers, ~50 P1 high-priority issues, and additional P2/P3 cleanup. This branch resolves all of them.
- Updated dependencies [3b7a79a]
  - @ship-it-ui/ui@0.0.2

## 0.0.1

### Patch Changes

- 1035968: v0 launch
- Updated dependencies [1035968]
  - @ship-it-ui/icons@0.0.1
  - @ship-it-ui/ui@0.0.1

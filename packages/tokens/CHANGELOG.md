# @ship-it-ui/tokens

## 0.0.12

### Patch Changes

- fe52b16: The package now includes its `CHANGELOG.md`. Every release before 1.0 is a patch, so the changelog, not the version number, says when behaviour changes. The docs page "Upgrading and stability" says how those entries are marked.
- fe52b16: `shipit build-tokens --check` now also reports status and accent text on the tints that badges, banners and listing cards draw. It prints a line starting with `~` for each pair below 4.5:1, and a `tints:` summary before the `contrast:` line. These lines do not change its exit code.

  The new flag `--strict-tints`, used with `--check`, makes them count: the command then exits with 1 when text on a tint is below 4.5:1, or when a colour cannot be read and `--allow-unverified` is not given.

- fe52b16: Behaviour change: in the light theme `okText`, `warnText` and `errText` are darker, so that words in them reach 4.5:1 on the tints of badges, banners and listing cards.

  - `okText`: `oklch(0.5 0.17 150)` is now `oklch(0.44 0.17 150)`.
  - `warnText`: `oklch(0.5 0.17 75)` is now `oklch(0.47 0.17 75)`.
  - `errText`: `oklch(0.5 0.19 25)` is now `oklch(0.49 0.19 25)`.

  A config that sets these roles is not affected.

- fe52b16: Behaviour change: `Switch`, `Checkbox` and `Radio` take a press just outside what is drawn. At every density, a press up to 12px from the middle of the control now toggles it; at touch density, up to 22px. What is drawn is the same size as before. A control at the very edge of a box that scrolls and has no padding can make that box scroll by 4px. Padding on the box prevents it, and so does `--density-comfortable-toggle-tap-area: 0px`. `Checkbox` and `Radio` are positioned now, as `Switch` was: give your own sticky header a `z-index`, so that they scroll under it.

  Behaviour change: at touch density a `Switch` with its label is 44px high, as `Checkbox` and `Radio` already are, so a tap just below one switch no longer toggles the next.

  The tokens package has five new density tokens: `tapMin`, `tapArea`, `toggleTapArea`, `pickerMinH` and `tableCheckSize`.

- fe52b16: `typography.lineHeight` in `ship-it.config.ts` now also takes the type steps, for example `lineHeight: { body: 1.6, h2: 1.2 }`. The `text-*` class of each step you set then uses that line height, and a `leading-*` class on the same element still wins. Nothing changes until you set a step.

  When you set a step, import the generated file from the stylesheet that imports `globals.css`, not from a script: Tailwind reads the line heights only there. Components that use the class of that step take the line height too, so rows and controls without a fixed height can grow.

## 0.0.11

### Patch Changes

- a9b2787: Three density sizes are corrected:

  - The touch `Chip` is 32px tall, as its documentation says. It rendered 40px.
    The `chipH` touch value (`--chip-h` under `data-density="touch"`) is now
    `32px`.
  - The medium `Switch` track is 20px tall at comfortable density, leaving the
    16px thumb a 1px margin on every side. It rendered 22px. The `switchTrackHMd`
    comfortable value (`--switch-track-h-md`) is now `20px`.
  - The touch medium `Switch` thumb travels 20px when checked, so it no longer
    overlaps the right edge of the track by 1px. The `switchTravelMd` touch value
    (`--switch-travel-md` under `data-density="touch"`) is now `20px`.

- a9b2787: A TypeScript project that `require`s one of these packages now gets the CommonJS type
  declarations. Each entry that has a `require` condition names its types inside `import` and
  `require`: the `.d.ts` file for `import`, the `.d.cts` file that the build already wrote for
  `require`. Before, both read the `.d.ts` file, which TypeScript on `node16` or `nodenext` takes
  as an ES module in these `"type": "module"` packages, so a CommonJS consumer got the wrong
  module kind (error TS1471 or TS1479). The files each condition loads at run time are unchanged.
- a9b2787: `shipit build-tokens` now says when your `ship-it.config` sets nothing that
  needs CSS (`· ship-it.config.ts sets nothing that needs CSS — nothing written`),
  where it used to say no config was found. "No config found" now appears only
  when there is no config file. Warnings about the config still go to stderr,
  now through `console.error` instead of `console.warn`.
- a9b2787: Errors and warnings about `ship-it.config` quote the text they echo from it as
  an escaped string, so a key, density or value that contains a line break shows
  as `\n` on one line instead of starting a new line in the build log. A line or
  paragraph separator, or a C1 control character such as U+0085, shows as its
  `\u` escape. A radius or density size given as something other than a string
  (a number, an object, or `undefined`) is now reported with its key, for example
  `Invalid CSS length for density.touch.controlHMd: expected a string such as
"36px", got undefined.`, where it used to fail with a JavaScript type error
  that did not name the key. The number `0` is accepted.
- a9b2787: `ship-it.config.ts` can now set more of the brand:

  - `radius` overrides any radius token (`xs`, `sm`, `md`, `base`, `lg`, `xl`,
    `full`), written as `--radius-<key>` on `:root`. Values must be `0`, a length
    in `px`, `rem`, `em` or `%`, `calc(...)` or `var(--name)`.
  - `shadow.dark` and `shadow.light` override `sm`, `base` and `lg` per theme,
    written as `--shadow-sm`, `--shadow` and `--shadow-lg`. A shadow of `none` is
    written as `0 0 #0000`: `none` inside the composed `box-shadow` list would
    invalidate the whole declaration and remove focus rings with it.
  - `typography.fontFamily.heading` sets the heading font family.

  A colour role can now be set to another role with `var(--name)`, for example
  `focusRing: 'var(--color-accent-text)'`.

  When you override `accent` with a colour that does not use `--accent-h`, the
  accent tints now follow it: `accentDim`, `accentGlow` and `accentSoft` are
  derived from your accent unless you set them, and `accentSoftText` follows
  `accentText`. `shipit build-tokens` prints a warning (`!`) when `accent` is
  overridden without `accentText`, and for an unknown top-level config key.

  Every value the build writes is now checked: a value containing `;`, `{`, `}`
  or `/*` fails the build with an error naming the key. A config key must now be
  a plain identifier (a letter, then letters, digits or `-`), and a value with
  unbalanced brackets or quotes is now an error.

- a9b2787: `ship-it.config.ts` has a new `density` key that sets density tokens per
  density. Each value is written on `:root` as the token's source variable,
  `--density-comfortable-<name>` or `--density-touch-<name>`, and `data-density`
  on an element still chooses between the two:

  ```ts
  export default defineConfig({
    density: { touch: { controlHMd: '48px' } },
  });
  ```

  writes `:root { --density-touch-control-h-md: 48px; }`. Values take the same
  forms as `radius`: `0`, a length in `px`, `rem`, `em` or `%`, `calc(...)` or
  `var(--name)`. An unknown density or token is ignored with a warning; an unsafe
  or malformed value fails the build with an error naming the key.

- a9b2787: Density tokens: every size that differs between comfortable and touch density
  (control heights, padding, gaps, text sizes and radii; field, search, chip,
  card, switch, checkbox and radio sizes) is now a token with a comfortable and
  a touch value, exported as `density` and emitted as one variable each, such as
  `--control-h-md`.

  The value is picked by the nearest `data-density` attribute, on `<html>` or on
  any element, so density can be set for a page or for one region:

  - `data-density="comfortable"` gives the comfortable values. It is also the
    default where no attribute is set.
  - `data-density="touch"` gives the touch values.
  - `data-density="auto"` follows the main pointer: touch values on a device
    whose main pointer is coarse, comfortable values otherwise.

  Each token can be overridden per density through a source variable:
  `--density-comfortable-<name>` sets the comfortable value and
  `--density-touch-<name>` the touch value, for example
  `:root { --density-touch-control-h-md: 48px; }`. Set these rather than the
  resolved variable (`--control-h-md`), which the density rules declare. A source
  variable set on `:root` reaches every density scope below it.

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

- a9b2787: Add role tokens a branded consumer can override without moving the accent.

  **New colour roles**, in both themes: `primary` (the fill of filled actions and
  of a control's "on" state), `onPrimary` (text on it), and `info` with `infoFg`
  and `infoText` (an informational status colour beside `ok`, `warn` and `err`).
  They generate `bg-primary`, `text-on-primary`, `border-primary`, `ring-primary`,
  `bg-info`, `text-info`, `text-info-fg` and `text-info-text`. By default each
  aliases the accent family (`accent`, `onAccent`, `accentText`), so nothing
  changes until you override one.

  **New font family** `heading` (`--font-family-heading`, `font-heading`) for
  titles. It defaults to the sans family.

  **Contrast fixes** for three default pairs that missed 4.5:1:

  - Dark theme `textDim` is slightly lighter (`#80808a`, was `#7c7c86`): 4.62:1 on
    `panel-2`, up from 4.37:1. Dim text looks a touch brighter.
  - Light theme `okFg` is pure black (`#000000`): 4.75:1 on `ok`, up from 4.47:1.
  - Light theme `warnFg` is white (`#ffffff`): 4.96:1 on `warn`, up from 3.99:1.
    Text on a solid warning fill in the light theme turns from near-black to white.

- a9b2787: Status-coloured words now read the status text roles (`text-ok-text`, `text-warn-text`, `text-err-text`) instead of the base roles. This covers field and inline-edit error messages, the required-field asterisk, `Badge`'s `ok`, `warn` and `err` variants, `StatCard` and `HealthScore` trend figures, a failed `FileChip`'s caption, destructive menu items in `DropdownMenu`, `ContextMenu` and `Menubar`, the `ok` and `warn` flags of `ListingCard` and `ListingDetail`, `ConfidenceIndicator`'s tier label and `EntityCard`'s stat values. With the default colours, success and warning text is slightly darker in the light theme.

  The text roles have their own default values and do not follow the base roles: a config that overrides `ok`, `warn` or `err` for a theme should set `okText`, `warnText` or `errText` too, or those words keep the default colour. `shipit build-tokens` now warns when it does not.

  Icons and dots are unchanged: the status icons in `Alert` and `Toast`, `StatusDot`'s dot and pulse ring, `EmptyState`'s icon plate, `ComparisonTable`'s yes and no icons and `ListingCard`'s favourite heart keep the base roles.

  The built-in entity types' `toneClass` values changed accordingly: `deployment` is now `text-ok-text`, `incident` `text-err-text` and `ticket` `text-warn-text`.

- a9b2787: `data-theme="dark"` or `data-theme="light"` on any element now themes that
  subtree, not only on `<html>`. A dark panel inside a light page, or a light
  card inside a dark one, gets the matching colours, shadows, text colour and
  `color-scheme`. Content rendered in a portal (dialogs, popovers, toasts) is
  outside the scope and takes the root theme.

  A config's dark colours no longer leak into the light theme. Before, a colour
  set under `color.dark` also applied to `<html data-theme="light">`. An app that
  is light-only and set a colour under `color.dark` must now set it under
  `color.light`.

  The generated override file now writes dark values under
  `:root:not([data-theme='light'])` and `[data-theme='dark']`, so it outranks a
  hand-written `:root` rule that sets the same token.

  Because the override file is committed, after upgrading run
  `shipit build-tokens` and commit the regenerated file: theme scopes and the
  light-theme fix depend on its new selectors.

- a9b2787: `shipit build-tokens --check` measures the contrast of both themes, built from
  the defaults and your `ship-it.config`: every text role on `bg`, `panel` and
  `panel-2`, accent text on its tinted plates, text on each solid fill, and the
  primary fill, focus ring and status colours against each surface (4.5:1 for
  text, 3:1 for the rest). It prints each failing pair, each pair whose colour it
  cannot read (such as `lab()`), and a summary, and exits 1 when any pair fails
  or cannot be read. `--allow-unverified` lets the unreadable pairs pass. The
  check runs even when there is no config file or the config writes no CSS, and
  after each rebuild under `--watch`.

  `build-tokens` now rejects an argument it does not recognise, printing the
  usage and exiting 1, where it used to ignore it.

- a9b2787: The type scale gains four steps, so a 12, 14 or 16px label no longer needs a
  pixel size written into its class:

  | Step    | Size | Variable               | Utility         | Config key                    |
  | ------- | ---- | ---------------------- | --------------- | ----------------------------- |
  | caption | 11px | `--font-size-caption`  | `text-caption`  | `typography.fontSize.caption` |
  | bodySm  | 12px | `--font-size-body-sm`  | `text-body-sm`  | `typography.fontSize.bodySm`  |
  | titleSm | 14px | `--font-size-title-sm` | `text-title-sm` | `typography.fontSize.titleSm` |
  | title   | 16px | `--font-size-title`    | `text-title`    | `typography.fontSize.title`   |

  `caption` is the same size as `mono` but is meant for small text in the UI
  font, so the two can be tuned apart. Each utility sets only the font size, not
  a line height, and `cn()` treats it as a font size, so a later one replaces an
  earlier one and a text colour beside it is kept. Each can be overridden in
  `ship-it.config.ts`.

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

## 0.0.10

### Patch Changes

- 035d1c5: Dependency refresh from the June/July dependabot batches: runtime bumps
  (@radix-ui/\* incl. slider 1.4.1, @xyflow/react 12.11.0) plus security
  overrides (undici, vite, esbuild, @babel/core, js-yaml) and tooling
  updates (vitest 3.2.6, shiki 4.2.0). No API changes.

## 0.0.9

### Patch Changes

- 2f70665: Make `--color-on-accent` theme-aware (near-black in dark, white in light) so
  `text-on-accent` is legible on the light theme's dark accent.

  `on-accent` is the foreground for components on an accent surface (primary /
  destructive / success Buttons, solid Badges, Switch, Checkbox, active
  Sidebar / NavBar / Calendar / Stepper / TabBar states, MapMarker,
  CopilotMessage). It was previously a hardcoded near-black literal in
  `globals.css`, which is correct on the dark theme's bright accent but failed
  contrast on the light theme's dark accent (near-black text on a dark teal
  surface). It is now a theme-aware semantic token — `#0a0a0b` in dark,
  `#ffffff` in light — emitted into `tokens.css` like every other semantic
  color and bridged through `@theme inline`. No component changes are needed;
  all consumers pick up the theme-aware value through the `text-on-accent` /
  `bg-on-accent` utilities.

## 0.0.8

### Patch Changes

- 52af924: Add three additive, non-breaking token sets:
  - **Soft-accent surface pair** — new `accentSoft` (a soft tinted plate
    surface) and `accentSoftText` (the readable accent foreground to use on
    that plate, aliasing `accentText`) semantic colors in both themes,
    wired through `@theme inline` so `bg-accent-soft` and
    `text-accent-soft-text` utilities resolve.
  - **1px hairline spacing token** — new `px: '1px'` step at the bottom of
    the spacing scale for decorative rules/borders, exposed as the
    `--spacing-px` Tailwind spacing utility.
  - **Sanctioned display font families** — new `displayTech`
    (Space Grotesk), `displayBold` (Archivo), and `displaySerif`
    (Fraunces) families, self-hosted in `@ship-it-ui/ui` via
    `@fontsource-variable/*` runtime dependencies and wired through
    `@theme inline` so `font-display-tech`, `font-display-bold`, and
    `font-display-serif` utilities resolve.

  All three are purely additive — no existing token names, values, or
  utilities change.

## 0.0.7

### Patch Changes

- 66be20b: Add consumer customization surface: `defineConfig` / `ShipItConfig` (importable from `@ship-it-ui/tokens/config`), a `shipit build-tokens [--watch]` CLI that emits a sparse override CSS at `.ship-it/tokens.css` (default), and the `LineHeightToken` type export. Existing consumers are unaffected — no config file means no override file. See `docs/customizing-tokens.md` for setup.

## 0.0.6

### Patch Changes

- e2b569e: Add consumer-marketplace semantic color tokens and hero display type sizes.

  **Colors** (both `colorSemanticDark` and `colorSemanticLight`, enforced by
  the `satisfies` constraint):
  - `rating` — gold for star fills, distinct from `warn` yellow
  - `ratingDim` — outline color for empty stars
  - `verified` — trust badge (aliases `ok` today; named separately so future
    divergence is cheap)
  - `sale` — promo / discount strike-through color
  - `saleText` — text-on-bg foreground for sale prices in light theme

  **Typography**: adds `displayLg: '72px'` and `displayXl: '96px'` for hero
  sections in consumer marketing pages. Existing `display: '56px'` is
  unchanged.

  Tailwind utility mappings (`--color-rating`, `--text-display-lg`, etc.) are
  wired through `packages/ui/src/styles/globals.css` so consumers get
  `bg-rating`, `text-verified`, `text-display-xl` automatically.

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

## 0.0.4

### Patch Changes

- 01246b3: Add a `lint:fix` npm script to both packages so `pnpm --filter
@ship-it-ui/icons lint:fix` (and the equivalent for tokens) runs
  `eslint src --fix`. Mirrors the script already present in the other
  publishable packages — no runtime or published-artifact change.

## 0.0.3

### Patch Changes

- 597a705: Internal hardening of the tokens package — no consumer-visible token values
  change.
  - `colorSemanticLight` now `satisfies Record<keyof typeof colorSemanticDark, string>`,
    so a missing or extra key in either theme is a compile error. The two
    themes can no longer drift silently.
  - `scripts/build-css.ts` test replaces the previous string-`toContain` checks
    with a snapshot of the full generated `tokens.css`. Any unintended drift in
    token names or values now fails CI.
  - README corrected: semantic color tokens live in `src/color.ts`, not in
    `@ship-it-ui/ui`'s `globals.css` (that file only re-binds them into
    Tailwind v4's `@theme inline` block).

## 0.0.2

### Patch Changes

- 3b7a79a: A repo-wide audit identified ~17 P0 blockers, ~50 P1 high-priority issues, and additional P2/P3 cleanup. This branch resolves all of them.

## 0.0.1

### Patch Changes

- 1035968: v0 launch

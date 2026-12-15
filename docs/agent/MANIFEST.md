# Agent context

<!-- Generated from the notes' frontmatter by ship-agent-context (`agent_context.py index`).
     Do not edit by hand; if this file conflicts in a merge, regenerate it. -->

## Unfinished work

- [branded-consumer-support-handoff](status/branded-consumer-support-handoff.md) — Hand-off. A branded consumer is to be rebuilt on these packages. Seven plans are built and pushed on `next-release`, the last on 2026-12-14 (app shell and section navigation). Left: optional packages, a theme controller…

## Instructions

- [no-signature-in-commits](instructions/no-signature-in-commits.md) — Never include an agent signature in commit messages

## Plans

- [app-shell-and-section-navigation](plans/app-shell-and-section-navigation.md) — AppShell (skip link, a dark rail that collapses to icons, a mobile drawer, an account slot, the main landmark); SectionNav, tab-styled links sharing Tabs' styles; MenuLinkItem; NavItem counts, disabled links and forced-… _(approved, completed)_
- [boards-and-markdown-packages](plans/boards-and-markdown-packages.md) — Two optional packages: `@ship-it-ui/boards` (SortableList and Board, moved by pointer drag or by a move menu and dialog) and `@ship-it-ui/markdown` (Markdown, MarkdownField, a hardened Mermaid subpath); plus CodeBlock,… _(approved)_
- [branded-consumer-theming-and-links](plans/branded-consumer-theming-and-links.md) — Let a branded app adopt the design system through config alone: Tailwind stable, a `primary` action role split from `accent`, `info`, a heading font, radius and shadow keys, nested theme scopes, a contrast check in the… _(approved, completed)_
- [component-behaviour-additions](plans/component-behaviour-additions.md) — Behaviour that existing components lack for a real app: Drawer and Dialog that can carry a footer and refuse to close, a Select option that means "all", vertical Tabs that fold, DataTable sorting that puts blanks last p… _(approved, completed)_
- [ds-upstream-gaps-roadmap](plans/ds-upstream-gaps-roadmap.md) — Ship-It DS — upstream-gaps roadmap (JP Euro feedback)
- [field-binding-and-form-drawer](plans/field-binding-and-form-drawer.md) — Field binds its control through context, so a label, hint and error reach any form control without a render prop; twelve controls take the binding and show an invalid state; seven thin field bundles, a password input an… _(approved, completed)_
- [filters-and-record-displays](plans/filters-and-record-displays.md) — A filter bar with a "more filters" popover, a Reset that keeps focus and an announced result count; record cards and rows whose title is the link or button; a column-visibility example for DataTable; remove buttons on T… _(approved, completed)_
- [page-states-links-and-page-header](plans/page-states-links-and-page-header.md) — The pieces a data page is built from. A loading state, an error state with retry, and one switch that shows loading, error, empty or content and tells a screen reader which; text and back links; a description list whose… _(approved, completed)_
- [size-tokens-and-density-scope](plans/size-tokens-and-density-scope.md) — Make sizes reachable from config and density a setting: four new type-scale steps and every component text size on the scale, control sizes as tokens with a comfortable and a touch value switched by `data-density` on an… _(approved, completed)_

## Decisions

- [agent-context-initialized](decisions/agent-context-initialized.md) — Initialized docs/agent/ for cross-session agent handoff
- [clickable-card-is-operated-through-a-button-that-ignores-the](decisions/clickable-card-is-operated-through-a-button-that-ignores-the.md) — A clickable Card keeps its div root and onClick; an empty inner button (pointer-events-none) serves the keyboard and screen readers, and the mouse reaches the content as before. Do not make the root a button, stretch a…
- [comparison-table-jsonld-strategy](decisions/comparison-table-jsonld-strategy.md) — JSON-LD (not microdata) for design-system structured data
- [dark-first-oklch-theming](decisions/dark-first-oklch-theming.md) — Dark-first OKLCH theming with a single `--accent-h` knob
- [density-is-a-scope-attribute](decisions/density-is-a-scope-attribute.md) — Density-dependent sizes are tokens with a comfortable and a touch value, picked by the nearest `data-density` (`comfortable`, `touch`, `auto`). Read them as `h-[var(--control-h-md)]`; never add a second column of touch…
- [heading-level-configurability](decisions/heading-level-configurability.md) — `titleAs` is the convention for configurable heading levels
- [internal-dep-cascade-on-publish](decisions/internal-dep-cascade-on-publish.md) — Keep internal-dep patch cascade on publish (revisit at 1.0)
- [link-provider-over-aschild](decisions/link-provider-over-aschild.md) — Every link a component renders uses `Anchor`, which renders the app link component from `LinkProvider` for internal hrefs. Never write a raw `<a>` in ui or shipit; do not add `asChild` to nav components
- [monorepo-package-split](decisions/monorepo-package-split.md) — Why the design system is split across many `@ship-it-ui/*` packages
- [nested-theme-scopes-over-inverse-tokens](decisions/nested-theme-scopes-over-inverse-tokens.md) — `data-theme` works on any element; dark tokens emit under `:root, [data-theme=dark]`, consumer dark overrides under `:root:not([data-theme=light]), [data-theme=dark]`. Do not add inverse-surface tokens
- [new-components-default-labels-follow-the-voice-guide](decisions/new-components-default-labels-follow-the-voice-guide.md) — New components take their default labels from the docs voice guide where it has a line ("Reading your world.", "We lost the thread.", "Retry"); the maintainer chose this over neutral placeholders on 2026-12-12
- [next-16-react-19-baseline](decisions/next-16-react-19-baseline.md) — Next.js 16 + React 19.2 is the design system's new baseline
- [no-storybook-migration](decisions/no-storybook-migration.md) — Storybook removed; docs-site MDX/TSX examples are the canonical demo surface
- [primary-role-split-from-accent](decisions/primary-role-split-from-accent.md) — Filled actions and control on-states read `primary`/`on-primary`; `accent` is never a CSS color (text uses `accent-text`, focus uses `focus-ring`); `info` is its own role
- [separate-renderer-packages](decisions/separate-renderer-packages.md) — Graph viewer / editor / map ship as separate optional packages, sharing only `graph-tokens`
- [ssr-rsc-support-strategy](decisions/ssr-rsc-support-strategy.md) — `"use client"` directives preserved through tsup; light-theme FOUC handled by `@ship-it-ui/next`
- [toast-function-is-for-client-code](decisions/toast-function-is-for-client-code.md) — toast() and toast.dismiss() raise toasts from client code outside React through a store kept on globalThis; one ToastProvider is still needed. It is not for server code: the package is one client bundle, so the call thr…
- [type-scale-is-for-words-not-glyphs](decisions/type-scale-is-for-words-not-glyphs.md) — A text size in a component is a scale utility (`text-caption`, `text-body-sm`, `text-body`, `text-title-sm`…), never `text-[12px]`. An icon glyph (`×`, `▾`, `✓`) or a size the scale lacks keeps its pixel literal, listed…
- [v0-changeset-patch-policy](decisions/v0-changeset-patch-policy.md) — All published packages stay at `patch` bumps while in v0.0.x

## Patterns

- [a-clickable-container-marks-itself-interactive](patterns/a-clickable-container-marks-itself-interactive.md) — A component whose root passes clicks to a control inside it puts data-interactive on its root when it has a control, so an outer clickable thing leaves its clicks alone and a plain one nested inside still forwards.
- [a-form-control-binds-to-its-field-with-usefieldcontrol](patterns/a-form-control-binds-to-its-field-with-usefieldcontrol.md) — A new form control takes its label, hint, error and required state from the Field around it by calling useFieldControl(props, kind) and spreading controlProps last; pick the kind by how the element is named, and wrap an…
- [a-page-level-component-is-documented-in-a-framed-demo-route](patterns/a-page-level-component-is-documented-in-a-framed-demo-route.md) — Documenting a component that is the whole page (AppShell)? Give it a route outside the docs layout and show it in iframes of fixed width with DemoFrame. An inline preview nests a second main and never reaches md.
- [columns-that-follow-an-elements-own-width](patterns/columns-that-follow-an-elements-own-width.md) — For one to N columns by an element's own width, use an auto-fill grid with a min() and max() floor on the element itself; a container query needs a wrapper that collapses in a popover or a centred column
- [component-authoring-shape](patterns/component-authoring-shape.md) — Component authoring shape
- [datetime-wrapper-pattern](patterns/datetime-wrapper-pattern.md) — `<time dateTime>` opt-in via `dateTime?: string | Date`
- [derive-during-render-stale-clear](patterns/derive-during-render-stale-clear.md) — Clear stale state during render, not in an effect
- [drift-test-for-codegen](patterns/drift-test-for-codegen.md) — Drift test for every committed codegen output
- [goto-in-progress-suppression](patterns/goto-in-progress-suppression.md) — Suppress position-driven `setActive` during a programmatic smooth scroll
- [group-data-state-radix](patterns/group-data-state-radix.md) — Radix `data-state` requires `group` on the parent
- [htmlattributes-omit-pattern](patterns/htmlattributes-omit-pattern.md) — `Omit` conflicting HTML attributes before extending
- [layout-that-changes-at-a-breakpoint](patterns/layout-that-changes-at-a-breakpoint.md) — A component whose layout flips at a breakpoint the caller picks (vertical Tabs folding to a strip): put the choice in a data attribute on each part and style with one @custom-variant, so CSS alone draws the first paint…
- [selection-ring-on-rendered-child](patterns/selection-ring-on-rendered-child.md) — Apply selection rings to the consumer-rendered child, not the wrapper
- [specialized-typed-exports](patterns/specialized-typed-exports.md) — Specialized typed exports + a convenience wrapper that doesn't forwardRef
- [structured-data-injection-pattern](patterns/structured-data-injection-pattern.md) — Structured-data injection pattern
- [test-setup-portal-axe](patterns/test-setup-portal-axe.md) — Axe must scan `document.body` for Radix-portaled content
- [theme-tokens-resolution-chain](patterns/theme-tokens-resolution-chain.md) — Token resolution chain: TS → tokens.css → @theme inline → Tailwind utilities

## Investigations

- [audit-2026-05-02-snapshot](investigations/audit-2026-05-02-snapshot.md) — Six-persona audit (2026-05-02) — original findings and what's been addressed since _(completed)_

## Open questions

- [1-0-stability-promise](open-questions/1-0-stability-promise.md) — When does the system cut 1.0, and what's the stability/deprecation promise?
- [combobox-submits-its-label-and-its-value](open-questions/combobox-submits-its-label-and-its-value.md) — A Combobox with `name` submits two form entries under that name: the typed label (its text input) and the chosen value (a hidden input), so FormData.get() returns the label. Fixing it changes what forms receive; the mai…
- [data-state-focus-and-repeated-announcements](open-questions/data-state-focus-and-repeated-announcements.md) — Open for the maintainer on DataState and ErrorState: focus falls to the page body after a retry succeeds, a second failure is not announced again, and the loading label is met twice when reading line by line
- [ds-css-publishing-approach](open-questions/ds-css-publishing-approach.md) — #2 — Which CSS-publishing approach for npm consumers: documented `@source` (C) or precompiled CSS entry (A)? _(answered)_
- [ds-display-font-choice](open-questions/ds-display-font-choice.md) — #1 — Which sanctioned display/heading font family to add? _(answered)_
- [ds-vehicle-logo-licensing](open-questions/ds-vehicle-logo-licensing.md) — #16 — Source & self-host 7 trademark make SVGs, or accept text fallback? _(answered)_
- [form-drawer-says-nothing-while-saving](open-questions/form-drawer-says-nothing-while-saving.md) — While FormDrawer is submitting, a screen reader hears nothing: Save becomes disabled and busy, with no live region. Announcing it needs a new prop for the status text; the maintainer decides whether to add one
- [spacing-step-sizes-to-audit](open-questions/spacing-step-sizes-to-audit.md) — Eleven components size themselves with `h-5`, `h-6`, `h-8` or `w-8`, which are 22, 28 and 40px here. Some look unintended (touch Chip 40px, documented 32px). The maintainer decides which to change; nothing was changed
- [variant-tone-callback-vocabulary-consolidation](open-questions/variant-tone-callback-vocabulary-consolidation.md) — Should `variant`/`tone`/`info`/`danger`/`muted`/`onSelect`/`onChange` be migrated to one consolidated vocabulary before 1.0?

## Scars

- [a-live-region-filled-as-it-mounts-is-not-announced](scars/a-live-region-filled-as-it-mounts-is-not-announced.md) — A status region must be in the page, empty, before its text changes; text set in a mount effect lands in the same instant and is likely missed. Leave the region empty for about 100ms after mount, then let it follow the…
- [a-router-link-has-already-prevented-the-click](scars/a-router-link-has-already-prevented-the-click.md) — Reacting to "a link was followed" in a parent click handler (close a drawer or menu)? Router links call preventDefault, so never skip on defaultPrevented. Tell a disabled link by aria-disabled; React bubbles through por…
- [a-scroller-clips-what-overhangs-it](scars/a-scroller-clips-what-overhangs-it.md) — Adding overflow-x-auto or overflow-hidden to something that holds focusable things? A focus ring is a shadow outside its box and gets clipped, a 1px overlap becomes a scrollbar, and a flex or grid item holding a scrolle…
- [a-shadow-focus-ring-vanishes-in-forced-colours](scars/a-shadow-focus-ring-vanishes-in-forced-colours.md) — Giving a control outline-none and a ring-[3px] focus ring? Forced colours (Windows High Contrast) drop box-shadows, so it shows no focus. Add focus-visible:outline-hidden; plain outline-hidden draws a permanent outline…
- [blanket-override-crosses-major-breaks-consumers](scars/blanket-override-crosses-major-breaks-consumers.md) — adding a pnpm override whose range spans a major boundary? check every consumer's expected major first
- [cbi-noncommercial-license](scars/cbi-noncommercial-license.md) — if reaching for the `cbi` (Custom Brand Icons) Iconify set, STOP — it is CC BY-NC-SA NonCommercial
- [ci-strict-resolution-masks](scars/ci-strict-resolution-masks.md) — if a new component imports from @ship-it-ui/<pkg> that isn't already declared as a peer or dep of THIS package, stop — CI's strict resolution will fail even though pnpm's workspace symlink hides it locally
- [class-merger-must-know-token-named-utilities](scars/class-merger-must-know-token-named-utilities.md) — Adding a `--text-*`, `--radius-*` or `--spacing-*` theme key? Add its name to the `extendTailwindMerge` config in `packages/ui/src/utils/cn.ts`, or `cn()` drops a colour beside it or keeps two conflicting classes. `cn.t…
- [docs-page-styles-and-broken-examples-pass-the-build](scars/docs-page-styles-and-broken-examples-pass-the-build.md) — A docs page with a mistyped example or component name still builds (grep the built site for the two error messages), and the unlayered .docs-prose rules beat component styles inside live examples
- [docs-props-data-is-stale-after-a-cached-build](scars/docs-props-data-is-stale-after-a-cached-build.md) — Checking apps/docs-site/.generated/ (docgen.json, examples.ts) after `turbo run build`? If the build came from cache those files are stale. Run `pnpm --filter docs-site run generate` first.
- [docs-site-stale-ui-dist](scars/docs-site-stale-ui-dist.md) — if a behavioural change to packages/ui/src/\* doesn't appear in apps/docs-site after the user 'restarts the dev server', packages/ui/dist/ is stale — `pnpm --filter @ship-it-ui/ui build && rm -rf apps/docs-site/.next` an…
- [drawer-sheet-axe-gap](scars/drawer-sheet-axe-gap.md) — if a new overlay test renders without firing a userEvent on the trigger, stop and add the open-then-axe assertion
- [focus-not-sr-only-unpositions-a-fixed-element](scars/focus-not-sr-only-unpositions-a-fixed-element.md) — Hiding something until focus (a skip link)? `sr-only focus:not-sr-only` sets position static and padding 0 on focus, beating `fixed` and `px-*`. Use `not-focus:sr-only` and keep position and padding always on.
- [git-stash-is-shared-by-every-worktree](scars/git-stash-is-shared-by-every-worktree.md) — About to tell an agent in a worktree to "stash, run, restore"? The stash stack is shared with the main checkout and every other worktree: a pop can apply someone else''s work. Have it write tests first, or set changes a…
- [graphnode-cssvar-hex-alpha](scars/graphnode-cssvar-hex-alpha.md) — if you see ${color}${alpha} or var(--color-…)${suffix} as part of a CSS string, stop — CSS vars are not hex strings
- [hoisted-linker-stale-nested-node-modules](scars/hoisted-linker-stale-nested-node-modules.md) — After a MAJOR dep bump, if a test/build dies with 'module X does not provide an export named Y' yet `pnpm ls` shows only the new version, suspect a stale NESTED node_modules copy left by a reused install under node-link…
- [hydration-theme-mismatch](scars/hydration-theme-mismatch.md) — if a hook initializes useState by reading document/window/localStorage, stop — that's hydration-unsafe even if guarded by typeof checks
- [icons-readme-codegen-drift](scars/icons-readme-codegen-drift.md) — if a README describes a codegen output path that doesn't have a drift test, the README has drifted from the script — verify against the script, not your memory
- [jsdom-has-no-matchmedia](scars/jsdom-has-no-matchmedia.md) — Adding a media query to a component? jsdom has no window.matchMedia, and this repository's tests hide that behind a stub in the test setup. Guard for a missing function and never call it for a component that did not ask…
- [math-round-midpoint-fires-onscroll-edge-mid-animation](scars/math-round-midpoint-fires-onscroll-edge-mid-animation.md) — if onScroll computes a slide index via Math.round(scrollLeft / width) and runs special edge-index work, the edge work fires HALFWAY through a programmatic smooth scroll (at scrollLeft = (target ± 0.5) \* width) — gate th…
- [numeric-spacing-steps-are-not-tailwind-defaults](scars/numeric-spacing-steps-are-not-tailwind-defaults.md) — Writing `h-5`, `h-6`, `h-8` (or `w-`, `p-`, `gap-`, `translate-x-` with 5, 6 or 8)? They resolve to 22, 28 and 40px from the token scale, not Tailwind’s 20, 24 and 32. For a fixed size use a bracket value or a step with…
- [offsetleft-is-measured-from-the-offsetparent](scars/offsetleft-is-measured-from-the-offsetparent.md) — Scrolling a child into view by setting scrollLeft from its offsetLeft? offsetLeft is measured from the nearest positioned ancestor, often body. Make the scroller `relative`, and never use scrollIntoView on a strip.
- [radix-dialog-takes-escape-before-a-controls-own-handler](scars/radix-dialog-takes-escape-before-a-controls-own-handler.md) — A control that closes its own popup on Escape in a React onKeyDown also closes the Dialog or Drawer around it: Radix listens on document in the capture phase. Prevent the default from a window capture listener while the…
- [radix-overlays-opened-without-their-own-trigger](scars/radix-overlays-opened-without-their-own-trigger.md) — A Radix Dialog opened through `open` has no trigger to return focus to: pass onCloseAutoFocus. A controlled Tooltip kept at open={false} still runs its open path on hover: prevent the trigger handlers.
- [radix-select-needs-an-undefined-value-to-submit-blank](scars/radix-select-needs-an-undefined-value-to-submit-blank.md) — How the Select wrapper drives Radix depends on the Radix release. On 2.2.6 a value of "" made a named Select submit its first option; on 2.4.4 (in use since 2026-12-12) "" is safe, a form reset restores the mounted valu…
- [react-hooks-v7-set-state-in-effect-false-positives](scars/react-hooks-v7-set-state-in-effect-false-positives.md) — when a new component needs an SSR mounted-flag or a post-mount DOM read, expect react-hooks/set-state-in-effect to fire; reach for a targeted eslint-disable with a Why-comment rather than restructuring into useSyncExter…
- [rebase-instant-scroll-fires-edge-snap](scars/rebase-instant-scroll-fires-edge-snap.md) — If you call scrollIntoView({behavior:'instant'}) to deliberately park scrollLeft at a position your scroll-listener treats as significant, arm an explicit consume-ref BEFORE the call — the resulting scroll event will fi…
- [reduced-motion-token-bypass](scars/reduced-motion-token-bypass.md) — if you see animate-[ship-*_220ms_…] with a literal millisecond value, stop — the token override won't reach it
- [scroll-behavior-smooth-overrides-scrollleft-setter](scars/scroll-behavior-smooth-overrides-scrollleft-setter.md) — if you set node.scrollLeft = X to do an 'instant' scroll on an element with CSS scroll-behavior: smooth (or the scroll-smooth Tailwind class), the assignment is actually animated — use scrollIntoView({behavior:'instant'…
- [scrollintoview-block-nearest-drags-window](scars/scrollintoview-block-nearest-drags-window.md) — if you call element.scrollIntoView({ inline: 'start' }) to reposition a horizontal scroll-snap viewport, know it ALSO scrolls the vertical axis — block defaults to 'start' and even block: 'nearest' scrolls the document…
- [ssr-controlled-vs-default-attrs](scars/ssr-controlled-vs-default-attrs.md) — if you see <details open={defaultOpen}> or <dialog open={defaultOpen}> or <input checked={defaultChecked}> in a component — stop, those are controlled attributes
- [tailwind-theme-key-without-namespace-is-silent](scars/tailwind-theme-key-without-namespace-is-silent.md) — Adding a token-backed utility? Compile it and look for the rule. `--z-*` in `@theme` made `z-modal` a no-op for seven months; use `@utility` when Tailwind has no theme namespace for the property
- [tailwind-v4-beta-caret](scars/tailwind-v4-beta-caret.md) — if you see ^x.x.x-beta or ^x.x.x-rc on a prerelease tag, stop — pin exact until GA
- [theme-tokens-in-globals-not-tokens-css](scars/theme-tokens-in-globals-not-tokens-css.md) — before flagging 'token X does not exist', grep BOTH packages/tokens/styles/tokens.css AND packages/ui/src/styles/globals.css — most-common false-positive in this repo
- [token-doc-drift-bg-brand](scars/token-doc-drift-bg-brand.md) — if a README or example uses bg-brand / text-brand / background — stop, those aren't real Tailwind classes in this system
- [turbo-build-order-ignores-peer-dependencies](scars/turbo-build-order-ignores-peer-dependencies.md) — A package whose tests or typecheck need another workspace package built must list it in devDependencies too: turbo `^build` follows dependencies and devDependencies, not peers. `ui` tests failed in every fresh checkout…
- [turbopack-mdx-plugin-serialization](scars/turbopack-mdx-plugin-serialization.md) — if you see `loader @next/mdx/mdx-js-loader.js does not have serializable options`, the rehype/remark plugins are being passed as imported function refs — swap them to string module names
- [two-copies-of-radix-focus-internals-loop-forever](scars/two-copies-of-radix-focus-internals-loop-forever.md) — A Select or menu inside an open Dialog or Drawer that hangs or overflows the stack means two copies of @radix-ui/react-focus-scope or react-dismissable-layer are installed; keep every Radix package on releases that shar…
- [usecontrollable-undefined-crash](scars/usecontrollable-undefined-crash.md) — if you see selected!.has(id) or value!.method() guarded by `!` in code consuming useControllableState, stop — find the EMPTY_SET (or empty default) and use it instead
- [vitest4-v8-ignore-next-n-dropped](scars/vitest4-v8-ignore-next-n-dropped.md) — Coverage threshold drops after a vitest major bump while tests pass? Old `v8 ignore next N` hints no longer exclude anything; use `/* v8 ignore start */ … /* v8 ignore stop */`

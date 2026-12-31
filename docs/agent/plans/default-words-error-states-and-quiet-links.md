---
type: plan
status: completed
approval: approved
created: 2026-12-30
updated: 2026-12-30
summary: A `LabelsProvider` for thirteen default words of `ui`; error states whose words, retry button, heading ref and panel can be set, also through `DataState`; `wrap` on `Button`; an underlined `TextLink` in the colour of its text; icon elements in `SegmentedControl` and `Accordion`; and a click on a card or a row focuses its control with no ring.
author: claude-opus-5-6
tags: [labels, error-state, button, text-link, icons, focus]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@61df708
---

# Plan: Default words, error states and quiet links

## Summary

An app with its own voice, or in another language, can today replace each default word only where a component is used, and four of the table's words not at all. This plan adds `LabelsProvider`, one place for thirteen of them. It fills small gaps around error states: the words of `DataState`'s default one, a ref to the heading, the look of the retry button, and a look without the panel. It adds `wrap` to `Button`, an underlined `TextLink` that keeps the colour of its text, and icon elements where only names were taken. One change is visible by default: a mouse click on a clickable card, row or record focuses its button or link, without drawing a focus ring. The biggest risk is that ring, which Chrome does draw for a plain `focus()`. Done when the tests pass and the Chrome check of the clicks prints `ok`.

## Context

- **Problem:** the default words follow the voice guide of this design system, and an app that wants others must wrap every component. `DataTable`'s own sort select always says "Sort by", "Default order", "Sort ascending" and "Sort descending". `DataState`'s default error cannot say what failed. After a click on a card opens a dialog, focus has nowhere to return to when the dialog closes.
- **Why now:** a branded consumer works around each of these in its own code until the release holds them.
- **Request:** the maintainer's recorded decisions on the consumer requests of December 2026: [what was declined or changed](../decisions/consumer-requests-of-december-2026-what-was-declined-or-chan.md).

## Success criteria

- SC-1: Words set once in a provider appear in every component that uses them, the table's sort select included, and a prop still wins. (stated)
- SC-2: The provider can be used in a server component. (stated)
- SC-3: `DataState`'s default error state can say what failed and give a reference. (stated)
- SC-4: An app can move focus to the heading of an `ErrorState`, set the look of its retry button, and show it without a panel. (stated)
- SC-5: A long `Button` label can wrap, and a link can be underlined in the colour of its text. (stated)
- SC-6: `SegmentedControl` options and `Accordion`'s `leadingIcon` take an icon name or an element. (stated)
- SC-7: A click on a clickable `Card`, record or table row leaves focus on its button or link, with no ring. (stated)

## Non-goals

- Other words of `ui`: see "The words, and why these" under Interfaces for what is left out and why.
- The words of `boards` and `markdown`, which take a `labels` prop of their own; `MarkdownProvider` in [the plan beside this one](board-move-rules-and-markdown-defaults.md) covers `Markdown`.
- Translation: no languages, plurals or functions. The provider takes finished strings.
- New default words. The voice guide's lines stay.
- Moving focus to an error by itself. The app decides when.
- Retry looks, a heading ref or the plain look through `DataState`: pass your own `errorState` for those.
- How icons are looked up by name.

## Constraints

- Default words come from the voice guide, and every one has a prop, except the two sort directions, which have none today and which only the provider sets, as the maintainer agreed ([new-components-default-labels-follow-the-voice-guide](../decisions/new-components-default-labels-follow-the-voice-guide.md)). The provider adds a layer between the prop and the default; it changes no default.
- A clickable `Card` stays a `div` with an inner button that ignores the pointer ([clickable-card-is-operated-through-a-button-that-ignores-the](../decisions/clickable-card-is-operated-through-a-button-that-ignores-the.md)).
- No export, prop or value is renamed or removed ([prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md)); every new prop is optional.
- Every changeset is a `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)) and names a visible change in a sentence starting "Behaviour change:".
- The repository is public: tracked files say "a branded consumer" and carry no request numbers.

## Facts and assumptions

### Facts

- F-1: the same words are written as parameter defaults in several files — evidence: `packages/ui/src/patterns/LoadingState/LoadingState.tsx:68`, `packages/ui/src/patterns/DataState/DataState.tsx:401`, `packages/ui/src/patterns/DataTable/DataTable.tsx:614`, `packages/ui/src/patterns/ErrorState/ErrorState.tsx:81`, `packages/ui/src/components/Dialog/Dialog.tsx:73`, `packages/ui/src/components/Dialog/Drawer.tsx:233`, `packages/ui/src/patterns/Alert/Alert.tsx:94`, `packages/ui/src/patterns/Banner/Banner.tsx:82`, `packages/ui/src/components/Toast/Toast.tsx:232`, `packages/ui/src/components/TextLink/TextLink.tsx:66`.
- F-2: `DataTableSortSelect` takes its two words as props, and `DataTable` passes neither — evidence: `packages/ui/src/patterns/DataTable/DataTableSortSelect.tsx:73`, `packages/ui/src/patterns/DataTable/DataTable.tsx:974`.
- F-3: `FormDrawer` and `ToastProvider` pass `undefined` on when their word is left out, so the default of the inner component applies — evidence: `packages/ui/src/patterns/FormDrawer/FormDrawer.tsx:252`.
- F-4: the package is built into one file that starts with `'use client'`, and every component above is a client module, so a context works in all of them. A server component may render a client provider with plain strings; `LinkProvider` needs a client file only because it is given a component — evidence: `packages/ui/tsup.config.ts:5`, `packages/ui/src/components/LinkProvider/LinkProvider.tsx:50`.
- F-5: `DataState` gives its default error state only the retry — evidence: `packages/ui/src/patterns/DataState/DataState.tsx:435`.
- F-6: the retry button's look is fixed, the ref of `ErrorState` is its root, and the heading takes no ref — evidence: `packages/ui/src/patterns/ErrorState/ErrorState.tsx:114`, `packages/ui/src/patterns/ErrorState/ErrorState.tsx:129`, `packages/ui/src/patterns/EmptyState/EmptyState.tsx:96`.
- F-7: the panel is one line of classes — evidence: `packages/ui/src/patterns/EmptyState/EmptyState.tsx:110`.
- F-8: a `Button` never wraps, and its height is fixed — evidence: `packages/ui/src/components/Button/Button.tsx:24`, `packages/ui/src/components/Button/Button.tsx:46`.
- F-9: `muted` and `plain` links are underlined only on hover — evidence: `packages/ui/src/components/TextLink/TextLink.tsx:18`.
- F-10: both icon props are names, looked up when drawn — evidence: `packages/ui/src/components/SegmentedControl/SegmentedControl.tsx:121`, `packages/ui/src/components/Accordion/Accordion.tsx:67`.
- F-11: a click on a card's text never reaches its button, which ignores the pointer, and a click on a record or a row is passed on with `click()`, which does not focus — evidence: `packages/ui/src/components/Card/Card.tsx:286`, `packages/ui/src/utils/forward-click.ts:44`. A row's button focuses itself already — evidence: `packages/ui/src/patterns/DataTable/DataTable.tsx:551`.
- F-12: ran: a click on text whose handler calls `focus()` on a button, in Chrome 159 and WebKit 27.2 → the button matches `:focus-visible`, so the ring shows, unless another control had focus before. With `focus({ focusVisible: false })` it never matches, in both; after Tab away and back it does match in Chrome. So the row buttons of F-11 draw a ring on a mouse click today.
- F-13: TypeScript's DOM types have no `focusVisible` — ran: `grep focusVisible node_modules/typescript/lib/lib.dom.d.ts` → nothing.
- F-14: ran: a button with a 44-letter label in a flex row 300px wide in Chrome, with `white-space: normal`, automatic height, a minimum height and a `min-width` of 0 → it wraps inside the row; with today's rules it is 359px wide.

### Assumptions

- A-1: Firefox honours `focusVisible: false`. If wrong, a click may draw a ring there, and nothing else is lost. Settled by a person before the release.
- A-2: No app relies on focus staying on the page after a click on a card. If wrong, its own `onClick` can move focus, since it runs after. Settled by the changeset, which names the change.

## Approach

**Chosen:** a context of strings, read by the components that own the words. The order is prop, provider, built-in word. The deciding factor for the set is that an app cannot sensibly write these words itself each time: they belong to controls and states that appear by themselves on many pages. For focus, the shared helper that focuses quietly gets the browser's own option for "no ring".

- **A provider for every default prop of every component:** rejected. It would be a second public interface as large as the first.
- **A label for each component (`dialogClose`, `drawerClose`):** rejected. An app says "Close" one way.
- **Functions as labels:** rejected. They cannot be passed from a server component, and none of the thirteen needs one.
- **Letting the card's button take the pointer, so the browser focuses it:** rejected by the card decision. It covers the links and the text in the card.
- **Hiding the ring with a class while the mouse is in use:** rejected. The browser has an option for it.

### Visible changes

- V-1: a mouse click or a tap on a clickable `Card`, a clickable `RecordCard` or `RecordRow`, or a `DataTable` row that opens something now focuses its button or link. No ring is drawn. A dialog opened that way returns focus there, and Enter or Space afterwards acts on that control.
- V-2: a click on a `DataTable` row with `onRowOpen` no longer draws a focus ring around its button.

## Risks and rollback

- R-1: a ring appears on a click in some browser. The Chrome check covers Chrome; A-1 covers Firefox.
- R-2: focusing scrolls the page, or closes something that watches focus. The helper passes `preventScroll` and marks the focus as quiet, as it does for row buttons today.
- R-3: a provider hides a word that a page needs to be different. Every word still has its prop.
- **Rollback:** one commit per task.

## Specification

### Requirements

- FR-1 (SC-1, SC-2): `LabelsProvider` sets any of the thirteen words for every component of `ui` under it, and works in a server component.
- FR-2 (SC-3): `DataState` passes a title, a description, a reference and a heading level to its default error state.
- FR-3 (SC-4): `ErrorState` and `EmptyState` take `titleRef` and `plain`; `ErrorState` takes `retryVariant` and `retrySize`.
- FR-4 (SC-5): `Button` takes `wrap`; `TextLink` takes `variant="underlined"`.
- FR-5 (SC-6): `SegmentedControl` options and `AccordionTrigger` take an icon name or an element.
- FR-6 (SC-7): a pointer click that activates a card, a record or a row focuses its control without a ring.

### Acceptance criteria

- AC-1 (FR-1): GIVEN a provider with all thirteen words WHEN each component under Interfaces renders without its own THEN it shows the provider's word; with its own prop, where it has one, the prop's; with no provider, today's.
- AC-2 (FR-1): GIVEN a `DataTable` with `sortSelect` under a provider WHEN its select shows THEN its name, its first option and the name of its direction button are the provider's.
- AC-3 (FR-1): GIVEN a docs page that is a server component and renders the provider around an `ErrorState` WHEN the site is built THEN the exported HTML holds the provider's words.
- AC-4 (FR-2): GIVEN `errorTitle`, `errorDescription`, `errorReference` and `errorTitleAs="h2"` WHEN `error` is set THEN the default error state shows them in its alert; with a custom `errorState` they do nothing.
- AC-5 (FR-3): GIVEN a `titleRef` WHEN `titleRef.current.focus()` is called THEN the heading has focus; without the prop the heading has no `tabindex`.
- AC-6 (FR-3): GIVEN `retryVariant="primary"` and `retrySize="md"` THEN the button has that look and keeps its focus while `retrying`.
- AC-7 (FR-3): GIVEN `plain` THEN the root has no border, background or padding class.
- AC-8 (FR-4): GIVEN `wrap` WHEN a long label sits in a flex row 300px wide THEN the button stays in the row on several lines, and a short label keeps today's height; without `wrap` the classes are unchanged.
- AC-9 (FR-4): GIVEN `variant="underlined"` THEN the link is underlined without hover and inherits its colour.
- AC-10 (FR-5): GIVEN an element as the icon THEN it is drawn, hidden from screen readers, and the control's name does not change; a string is still a name.
- AC-11 (FR-6): GIVEN a clickable card, a `RecordRow` with `onClick` and a table row with `onRowOpen` WHEN its text is clicked THEN its button has focus and does not match `:focus-visible`; after Tab and Shift+Tab it does.
- AC-12 (FR-6): GIVEN a click on another control inside, a modified click on a row, or one that ends a text selection in a row THEN focus is not moved, as the click is not passed on today.

### Non-functional targets

- A component outside any provider renders the same markup as today.

### Interfaces and data shapes

- `LabelsProvider({ labels, children })`, `labels: Partial<DefaultLabels>`. A provider inside another replaces only the words it gives. Exported from `@ship-it-ui/ui` with the types `DefaultLabels` and `LabelsProviderProps`.
- `DataStateProps`: `errorTitle?: ReactNode`, `errorDescription?: ReactNode`, `errorReference?: ReactNode`, `errorTitleAs?: HeadingLevel`.
- `EmptyStateProps` and `ErrorStateProps`: `titleRef?: Ref<HTMLHeadingElement>`, `plain?: boolean`.
- `ErrorStateProps`: `retryVariant?: ButtonProps['variant']` (default `'secondary'`), `retrySize?: ButtonProps['size']` (default `'sm'`).
- `ButtonProps.wrap?: boolean`, default `false`.
- `TextLinkProps.variant` also takes `'underlined'`.
- `SegmentedControlOption.icon` and `AccordionTriggerProps.leadingIcon`: `string | ReactElement`.

**The words, and why these.** All are plain strings.

| Key              | Built-in word         | Read by                                         |
| ---------------- | --------------------- | ----------------------------------------------- |
| `loading`        | `Reading your world.` | `LoadingState`, `DataState`, `DataTable`        |
| `loaded`         | `Loaded.`             | `DataState`                                     |
| `empty`          | `Nothing to show`     | `DataState`                                     |
| `errorTitle`     | `We lost the thread.` | `ErrorState`, also inside `DataState`           |
| `reference`      | `Reference`           | `ErrorState`                                    |
| `retry`          | `Retry`               | `ErrorState`                                    |
| `close`          | `Close`               | `Dialog`, `Drawer`, and `FormDrawer` through it |
| `dismiss`        | `Dismiss`             | `Alert`, `Banner`, toasts                       |
| `externalLink`   | `opens in a new tab`  | `TextLink`                                      |
| `sortBy`         | `Sort by`             | `DataTableSortSelect`, also inside `DataTable`  |
| `defaultOrder`   | `Default order`       | the same                                        |
| `sortAscending`  | `Sort ascending`      | the direction button beside that select         |
| `sortDescending` | `Sort descending`     | the same                                        |

The first six are the lines of the voice guide and the two words beside them, which carry this system's own tone. The next three name controls that a screen reader meets on almost every page. The last four could not be set at all in the table's own select, and the two directions have no prop anywhere: only the provider sets them, because nobody asked for a prop. Left out: words that belong to one form or list and are chosen there (`FormDrawer`'s "Save" and "Cancel", `FilterPanel`'s "Reset", `Combobox`'s "No matches", `Select`'s placeholder, `DataTable`'s "No data", which `emptyState` replaces); `Spinner`'s and `SkeletonGroup`'s older "Loading", which a decision leaves apart; and names fixed inside a component, such as `Pagination`'s, which have no prop yet.

### Edge cases

- **An empty string:** it is a word like any other and is used; only `undefined` falls through, in a prop and in the provider.
- **Toasts:** they are drawn by `ToastProvider`, so `LabelsProvider` goes outside it.
- **Links in `Markdown`:** `Markdown` always passes its own words for an external link, so the provider does not reach them.
- **A heading focused while the state is announced:** it would be read twice. The docs say to pass `live="off"` with a moved focus. A new `announceKey` with a live region mounts the heading anew and drops its focus.
- **A single word longer than the row in a `wrap` button:** it is not broken.
- **A click handler that opens a dialog:** focus moves to the control first, then the handler runs, so the dialog knows where to return.
- **A card around a `label`:** its click is still cancelled as today; the focus call does not depend on it.

## Verification

- **Setup:** `pnpm install --frozen-lockfile`; Google Chrome installed.
- **Baseline at `7692eaa`** (`61df708` adds notes only): 53 of 53 build, test, typecheck and lint tasks pass, ui 3,473 tests, as recorded in [the touch plan](touch-sizes-for-every-control.md).
- **Final check:** `pnpm exec turbo run build test typecheck lint --force --concurrency=3` → passes; `node apps/docs-site/scripts/layout-check.mjs` and `node apps/docs-site/scripts/overlay-check.mjs` → every line `ok`; `pnpm exec changeset status` → nothing above `patch`. SC-1 by AC-1 and AC-2; SC-2 by AC-3; SC-3 by AC-4; SC-4 by AC-5 to AC-7; SC-5 by AC-8 and AC-9; SC-6 by AC-10; SC-7 by AC-11 and AC-12.
- **By a person, before the release:** a click on a card in Firefox and in Safari shows no ring; a tap on a card with a screen reader on a phone still opens it.

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root, with `--concurrency=3` for turbo. Run a command with an unquoted glob or a loop under `bash -c '…'`.
- Tests need built dependencies: `pnpm exec turbo run test --filter=@ship-it-ui/ui` builds them first. For one file: `pnpm exec turbo run build --filter=@ship-it-ui/ui^... && pnpm --filter @ship-it-ui/ui exec vitest run <path inside packages/ui>`. Do not run a docs build and the ui tests at once: both write `packages/ui/dist`.
- Tests use vitest with explicit imports, React Testing Library, `userEvent`, and `vitest-axe` where the file already does. Write the new tests first, run them on the unchanged code and say in your report which failed. Find elements by role and name. jsdom has no layout and does not know `:focus-visible` as a browser does: assert class tokens and `toHaveFocus()`.
- eslint-plugin-react-hooks v7 is strict: do not read or write a ref during render, and do not set state in an effect to follow a prop.
- Every file with a hook or a context starts with `'use client'`. `className` is merged with `cn`, the caller's last; use semantic token classes and logical properties; write a class that reads a CSS variable with brackets, `min-h-[var(--x)]`, because the configured `tailwind-merge` does not know the parenthesis form. Spacing steps 5, 6 and 8 are 22, 28 and 40px here: for a fixed size write a bracket value.
- Every new prop is optional and has a JSDoc comment, from which the docs props tables are built. An app that passes none of the new props gets today's markup and classes, except where the card names a visible change.
- An example is `apps/docs-site/examples/<component>/<name>.tsx` with `'use client'` and a default export, shown with `<LivePreview example="<component>/<name>" />`. After a docs build, `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0.
- A Chrome check of a layout is a module `apps/docs-site/scripts/layout-checks/<name>.mjs` that exports `name` and an async `run(page, helpers)`, like its neighbours. Run it on a fresh docs build. Show it failing first, on the unchanged component or with the new prop taken out of its example, and put the `FAIL` line in your report. Never loosen a check to make it pass.
- A changeset is a new file `.changeset/<name>.md`: `---`, `'@ship-it-ui/ui': patch`, `---`, a blank line, then plain sentences for someone using the component. Start a visible change with "Behaviour change:".
- The repository is public: name no consumer or outside product, and no request number. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- No new dependency. Format what you touch with `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it. Do not edit `docs/agent/`, `.private/` or files outside your card. Stage by path; never `git add -A`; never `git stash`.

### T1 — The provider, and the words of controls

- **Depends on:** none
- **Covers:** FR-1, AC-1
- **Files:** `packages/ui/src/components/LabelsProvider/LabelsProvider.tsx` (new), `packages/ui/src/components/LabelsProvider/LabelsProvider.test.tsx` (new), `packages/ui/src/components/LabelsProvider/index.ts` (new), `packages/ui/src/index.ts` (modify), `packages/ui/src/components/Dialog/Dialog.tsx` (modify), `packages/ui/src/components/Dialog/Drawer.tsx` (modify), `packages/ui/src/patterns/Alert/Alert.tsx` (modify), `packages/ui/src/patterns/Banner/Banner.tsx` (modify), `packages/ui/src/components/Toast/Toast.tsx` (modify), `packages/ui/src/components/TextLink/TextLink.tsx` (modify), `packages/ui/src/patterns/FormDrawer/FormDrawer.tsx` (modify)
- **Do:**
  - `LabelsProvider.tsx` holds the type `DefaultLabels` with thirteen keys, a JSDoc line for each that names its readers, the built-in words, the context and the provider. The keys, their words and their readers: `loading` "Reading your world." (`LoadingState`, `DataState`, `DataTable`); `loaded` "Loaded." and `empty` "Nothing to show" (`DataState`); `errorTitle` "We lost the thread.", `reference` "Reference" and `retry` "Retry" (`ErrorState`); `close` "Close" (`Dialog`, `Drawer`, and `FormDrawer` through it); `dismiss` "Dismiss" (`Alert`, `Banner`, toasts); `externalLink` "opens in a new tab" (`TextLink`); `sortBy` "Sort by", `defaultOrder` "Default order", `sortAscending` "Sort ascending" and `sortDescending` "Sort descending" (`DataTableSortSelect`, also inside `DataTable`). All are plain strings. `LabelsProvider` takes `labels: Partial<DefaultLabels>` and `children`, and is exported from the package root with the types `DefaultLabels` and `LabelsProviderProps`. A key left out or `undefined` keeps the outer provider's word, else the built-in one. Memoise the merged value. `useDefaultLabels()` returns all thirteen and is not exported from the package: `index.ts` names what it exports.
  - `Dialog`, `Drawer`, `Alert`, `Banner`, `ToastCard` and `TextLink` read their word from it in place of the parameter default: `const label = closeLabel === undefined ? labels.close : closeLabel`. Only `undefined` falls through: `null` and an empty string are kept, as today. Where a component passes `undefined` on to another, leave that as it is. The JSDoc of each prop says: default the provider's word, else today's. In `FormDrawer.tsx` only the JSDoc of its close label changes.
  - Tests in the new file: for each of the six, the prop, the provider and neither; a provider inside another; an empty string; a toast under a `LabelsProvider` that is outside `ToastProvider`.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes, with the tests of `LabelsProvider.test.tsx` shown failing before the components read the context
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T2 — The words of states and of the sort select

- **Depends on:** T1
- **Covers:** FR-1, AC-1, AC-2, AC-3
- **Files:** `packages/ui/src/patterns/LoadingState/LoadingState.tsx` (modify), `packages/ui/src/patterns/ErrorState/ErrorState.tsx` (modify), `packages/ui/src/patterns/DataState/DataState.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTableSortSelect.tsx` (modify), `packages/ui/src/components/LabelsProvider/LabelsProvider.test.tsx` (modify), `apps/docs-site/app/(docs)/foundations/voice-and-content/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/data-table/page.mdx` (modify), `.changeset/default-words-in-one-place.md` (new)
- **Do:**
  - The five components read `loading`, `loaded`, `empty`, `errorTitle`, `reference`, `retry`, `sortBy`, `defaultOrder`, `sortAscending` and `sortDescending` as T1's do, prop first where there is one. `DataState` works its three words out once and uses each for both the state and the announcement. `DataTable` needs no change for the select, which reads the context itself.
  - Tests: the same three cases for each, `title={null}` on an `ErrorState`, which shows no title, and AC-2 on a `DataTable` with `sortSelect` and a sortable column with `hideBelow`, sorted ascending and then descending, since the button names one direction at a time.
  - The voice page gets a section "Your own words": the table of the thirteen words (the type `DefaultLabels` in `LabelsProvider.tsx` has them, with their readers), the order prop, provider, built-in, where the provider goes (in the root layout, outside `ToastProvider`), and what it does not cover. The page is a server component: import `LabelsProvider` and `ErrorState` from the package in the MDX, as `apps/docs-site/app/(docs)/shipit/entity-table/page.mdx` imports from its package, and render an `ErrorState` with a `reference` and `live="off"` inside a provider with the title "That did not load." and the reference word "Quote this". The table's page says where its select's words come from.
  - One changeset for T1 and T2.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3 && bash -c "grep -c 'Quote this<!-- -->:' apps/docs-site/out/foundations/voice-and-content/index.html"` → at least 1. That is the rendered form; if React writes it otherwise, search for what it writes, not for a code sample
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T3 — Error and empty states

- **Depends on:** T2
- **Covers:** FR-2, FR-3, AC-4, AC-5, AC-6, AC-7
- **Files:** `packages/ui/src/patterns/EmptyState/EmptyState.tsx` (modify), `packages/ui/src/patterns/EmptyState/EmptyState.test.tsx` (modify), `packages/ui/src/patterns/ErrorState/ErrorState.tsx` (modify), `packages/ui/src/patterns/ErrorState/ErrorState.test.tsx` (modify), `packages/ui/src/patterns/DataState/DataState.tsx` (modify), `packages/ui/src/patterns/DataState/DataState.test.tsx` (modify), `apps/docs-site/examples/error-state/whole-page.tsx` (new), `apps/docs-site/app/(docs)/patterns/error-state/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/empty-state/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/data-state/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/page-container/page.mdx` (modify), `.changeset/error-states-to-fit-a-page.md` (new)
- **Do:**
  - `EmptyState` takes `titleRef?: Ref<HTMLHeadingElement>`, given to the heading; only then the heading also gets `tabIndex={-1}` and `outline-none`, because focus reaches it from script alone. It takes `plain`, which leaves out the radius, border, background and padding of the root and keeps the column, the gap and the centring.
  - `ErrorState` declares and passes on both, and gives `retryVariant?: ButtonProps['variant']` (default `'secondary'`) and `retrySize?: ButtonProps['size']` (default `'sm'`) to its button. The button stays the one that keeps focus while `retrying`.
  - `DataState` takes `errorTitle`, `errorDescription` and `errorReference` (each `ReactNode`) and `errorTitleAs` (`HeadingLevel`), all optional, and passes them to its default error state only. An error title that is `undefined` falls back as in T2. Their JSDoc says that a custom `errorState` ignores them, and repeats that a raw exception message is not for the reader.
  - The example is a failed page: a `PageContainer` around an `ErrorState` with `titleAs="h1"`, `plain`, `retryVariant="primary"`, `retrySize="md"`, `live="off"`, and a button above it that brings the error up and moves focus to its heading, in an effect that runs when the error appears. Inside the preview use `titleAs="h2"`, since the docs page has its own `h1`.
  - Docs: on the error page, sections for the heading's focus, with two cautions (with a moved focus pass `live="off"`, or the text is read twice; a new `announceKey` with a live region mounts the heading anew and drops its focus), and for a whole page; one sentence each on the empty state's, the data state's and the container's page.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes, with the new tests of the three components shown failing first; `pnpm exec turbo run build --filter=docs-site --concurrency=3` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T4 — Buttons that wrap and underlined links

- **Depends on:** T1
- **Covers:** FR-4, AC-8, AC-9
- **Files:** `packages/ui/src/components/Button/Button.tsx` (modify), `packages/ui/src/components/Button/Button.test.tsx` (modify), `packages/ui/src/components/TextLink/TextLink.tsx` (modify), `packages/ui/src/components/TextLink/TextLink.test.tsx` (modify), `apps/docs-site/examples/button/wrap.tsx` (new), `apps/docs-site/examples/text-link/variants.tsx` (modify), `apps/docs-site/app/(docs)/components/button/page.mdx` (modify), `apps/docs-site/app/(docs)/components/text-link/page.mdx` (modify), `apps/docs-site/scripts/layout-checks/button-wrap.mjs` (new), `.changeset/buttons-that-wrap-and-underlined-links.md` (new)
- **Do:**
  - `wrap` adds, after the size's classes and before the caller's, `h-auto min-w-0 max-w-full whitespace-normal py-[4px] text-center` and the size's height as a minimum: `min-h-[var(--control-h-sm)]`, `min-h-[var(--control-h-md)]` or `min-h-[var(--control-h-lg)]`, each written out. Keep it out of `buttonStyles`, whose exported classes are also used without a merge. It works in every variant and with `asChild`. The icon and the trailing slot get `shrink-0` when `wrap` is set.
  - `TextLink` gets `underlined`: `text-inherit underline underline-offset-[3px] hover:decoration-2`. The JSDoc and the docs page say: for a link in running text that should not draw the eye, since it does not rely on colour.
  - The example has three buttons with a long label, of three variants, in a flex row 300px wide, and one short one with `wrap`, each box with a `data-testid`. The check `button-wrap` requires that no button leaves its row, that a long one is taller than one line, and that the short one is as high as a `Button` without `wrap`.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3 && node apps/docs-site/scripts/layout-check.mjs --only button-wrap` → `ok button-wrap`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T5 — Icon elements in segments and accordions

- **Depends on:** none
- **Covers:** FR-5, AC-10
- **Files:** `packages/ui/src/components/SegmentedControl/SegmentedControl.tsx` (modify), `packages/ui/src/components/SegmentedControl/SegmentedControl.test.tsx` (modify), `packages/ui/src/components/Accordion/Accordion.tsx` (modify), `packages/ui/src/components/Accordion/Accordion.test.tsx` (modify), `apps/docs-site/examples/segmented-control/with-icons.tsx` (modify), `apps/docs-site/app/(docs)/components/segmented-control/page.mdx` (modify), `apps/docs-site/app/(docs)/components/accordion/page.mdx` (modify), `.changeset/icon-elements-in-segments-and-accordions.md` (new)
- **Do:**
  - Both props become `string | ReactElement`. A string is looked up as today, with the same markup. An element goes in a `span` with `aria-hidden` and `inline-flex shrink-0`, and in the accordion `text-text-dim` too. Its size is the caller's; the JSDoc gives the size the names are drawn at (12 or 14px in segments, 16px in the accordion).
  - Tests: AC-10 for both, and that an element with a title of its own adds nothing to the control's name.
  - Add one element to the segmented control's example, and a sentence to each page.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes, with the new tests shown failing first
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T6 — A click focuses the control it activates

- **Depends on:** T2
- **Covers:** FR-6, AC-11, AC-12
- **Files:** `packages/ui/src/utils/quiet-focus.ts` (modify), `packages/ui/src/utils/quiet-focus.test.ts` (modify), `packages/ui/src/utils/forward-click.ts` (modify), `packages/ui/src/utils/forward-click.test.ts` (modify), `packages/ui/src/components/Card/Card.tsx` (modify), `packages/ui/src/components/Card/Card.test.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.test.tsx` (modify), `packages/ui/src/patterns/RecordRow/RecordRow.test.tsx` (modify), `packages/ui/src/patterns/RecordCard/RecordCard.test.tsx` (modify), `apps/docs-site/app/(docs)/components/card/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/record-row/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/record-card/page.mdx` (modify), `apps/docs-site/scripts/layout-checks/click-focuses.mjs` (new), `.changeset/clicks-focus-what-they-activate.md` (new)
- **Do:**
  - `focusQuietly` takes `FocusOptions & { focusVisible?: boolean }`, which the DOM types lack, and passes it on. A comment says why it is needed: after a click on text nothing has focus, and a plain `focus()` then shows the ring in Chrome and Safari.
  - `forwardClickToControl` calls `focusQuietly(control, { preventScroll: true, focusVisible: false })` just before `control.click()`, after all its checks, so a click it does not pass on moves no focus. This covers `RecordRow`, `RecordCard` and both kinds of table row.
  - `RowButton` in `DataTable` keeps its own call for a direct click, which Safari does not focus, but skips it when the button has focus already, so that it does not turn a ring on or off; for a click with a `detail` above 0 it passes `focusVisible: false`.
  - `Card`: in the root's click handler, for a click with a `detail` above 0 that is not left to another control, focus the inner button the same way before calling `onClick`. A keyboard or programmatic click moves nothing.
  - Tests: AC-11 without the ring part, AC-12, that the control has focus by the time `onClick` runs, and the options passed to `focus()`. The existing test "focuses the button quietly before it opens the row, without scrolling to it" in `DataTable.test.tsx` expects `{ preventScroll: true }`: change only that to `{ preventScroll: true, focusVisible: false }`. If any other existing test asserts where focus is after a click and fails, stop and report it.
  - The check `click-focuses` opens the pages of the examples `card/interactive`, `record-row/list` and `data-table/row-open`, clicks the text of one of each with nothing focused before, and requires AC-11. In `record-row/list` the control is the row's link, since its rows have an `href`; `RecordRow` with `onClick` is covered by the unit test. The row of the table opens a drawer that takes focus at once, so record from a capturing `focusin` listener which control was focused and whether it matched `:focus-visible` at that moment; then close the drawer with Escape and require that focus is back on the row's button.
  - Docs: one sentence on each of the three pages. Changeset, marked "Behaviour change:", with two sentences: a mouse click or a tap on a clickable `Card`, a clickable `RecordCard` or `RecordRow`, or a `DataTable` row that opens something now focuses its button or link, without drawing a ring, so a dialog opened that way returns focus there and Enter or Space afterwards acts on that control; and a click on a `DataTable` row with `onRowOpen` no longer draws a ring around its button. Add that a handler which moves focus itself still wins, because it runs after.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3 && node apps/docs-site/scripts/layout-check.mjs --only click-focuses` → `ok click-focuses`; `node apps/docs-site/scripts/overlay-check.mjs` → every line `ok`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: The provider, and the words of controls"]
  T2["T2: The words of states and of the sort select"]
  T3["T3: Error and empty states"]
  T4["T4: Buttons that wrap and underlined links"]
  T5["T5: Icon elements in segments and accordions"]
  T6["T6: A click focuses the control it activates"]
  T1 --> T2
  T2 --> T3
  T1 --> T4
  T2 --> T6
```

- Wave 1: T1, T5 (can run in parallel)
- Wave 2: T2, T4 (can run in parallel)
- Wave 3: T3, T6 (can run in parallel)
- Critical path: T1 → T2 → T3

## Open questions

None open. The maintainer settled these on 2026-12-30:

- The provider also covers "Sort ascending" and "Sort descending", the names of the direction button beside the sort select.

## Audit

**The code, 2026-12-30.** An independent reviewer read the six commits, tried them in Chrome and found no fault. Seven pieces of behaviour of this plan and of earlier fixes were taken out one at a time, and each made a test fail. AC-3 holds: a server page renders the default words.

Two things differ from the cards. A small `Button` with `wrap` has 2px of vertical padding, not 4px, so that a label that fits on one line keeps the button's height. `EmptyState` with `title={null}` draws no heading; it drew an empty one.

**The plan.**

An independent reader read this on 2026-12-30 and ran T6 on the real components in Chrome: a click focuses the control and draws no ring, a selection made by dragging stays, and one existing test needs its expected options changed, which T6 now says. What the cards needed from other sections is in them. `??` in T1 would have shown the default title for `title={null}`, which shows nothing today: T1 now lets only `undefined` fall through. The linter's three warnings were read and do not apply. Not covered: `wrap` in a browser, Firefox and Safari, the server build (AC-3).

## Status

Approved by the maintainer on 2026-12-30, together with the four other plans that were left, to be built on `consumer-requests-2026-12` and pushed there as each part passes. No pull request and no release. An independent reader checks the plan before its build starts.

**Built on 2026-12-30**, all six tasks, pushed to the branch.

Still to be shown, by a person: Safari and Firefox (the click that focuses, A-1), a touch device and a screen reader.

| Task                                          | Commit     |
| --------------------------------------------- | ---------- |
| T1 The provider, and the words of controls    | `b492a0b`  |
| T2 The words of states and of the sort select | `d593e3e2` |
| T3 Error and empty states                     | `ee24a96c` |
| T4 Buttons that wrap and underlined links     | `c64a2c0e` |
| T5 Icon elements in segments and accordions   | `284ea99`  |
| T6 A click focuses the control it activates   | `9f9c2fd9` |

Checks at `9f9c2fd9`: build, tests, types and lint of `ui` (3,706 tests) and the docs build pass; `layout-check.mjs` (17, `click-focuses` and `button-wrap` among them) and `overlay-check.mjs` (14) print `ok`.

## Related

- [link-provider-over-aschild](../decisions/link-provider-over-aschild.md) — the provider this one is shaped after
- [page-states-links-and-page-header](page-states-links-and-page-header.md) — how the states and `TextLink` were built
- [consumer-requests-december-2026-programme](../status/consumer-requests-december-2026-programme.md) — the nine plans and what is left

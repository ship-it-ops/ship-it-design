---
type: plan
status: completed
approval: approved
created: 2026-12-29
updated: 2026-12-29
summary: Tabs and tables that scroll in their own box and stay reachable by keyboard; a sort select the table places itself; rows that open something without a link; table size, flush edges and quiet sort marks; Badge truncate; record actions and Card headers that wrap; AppShell with a chosen breakpoint and a drawer that closes when the window widens; small fixes to NavItem, SectionNav, PageContainer and scroll boxes. New options are off by default; seven visible changes are named.
author: claude-opus-5-6
tags: [tabs, data-table, record-row, card, badge, app-shell, sidebar, section-nav, responsive]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@8d89a96
---

# Plan: Tabs, tables, rows and the app shell on narrow screens

## Summary

On a phone, a wide table or a long row of tabs widens the whole page today, a hidden column cannot be sorted without extra work by the caller, and wide action buttons squeeze a card's title. This plan fixes those in `@ship-it-ui/ui`, mostly through optional props, and gives `AppShell` a breakpoint the application chooses. Each part extends what the component already has: the strip that a vertical `Tabs` folds into, the existing `DataTableSortSelect`, and the Tab stop just built for long dialogs. The biggest risk is the changes that existing apps see without asking; there are seven, each in a changeset. Done when each card's tests pass and a new Chrome script, `apps/docs-site/scripts/layout-check.mjs`, prints `ok` for every check.

## Context

- **Problem:** eight tabs in a 390px window make the page 773px wide. A ten-column table does the same. A sortable column hidden on a small screen can only be sorted if the caller places and wires a second control. A table row can lead somewhere only through a link. A long badge cannot be cut. Wide actions leave a card's title one word a line, and overflow a small card. A record row with media, status, a date and two buttons leaves its title no width at 390px. `AppShell` always switches at 768px, and its phone drawer stays open over the rail when the window widens. A `NavItem` draws an empty pill for `badge={false}`.
- **Why now:** a branded consumer has many list pages that people use on phones, and moves them onto the design system next. All the plans for this list of requests land on one branch and ship as one release (the maintainer, 2026-12-29: "we want one release for all the work").
- **Request:** the maintainer, on 2026-12-28, about the consumer's list of requests: "Please review and identify what needs to be done and plan for it", and then "Go ahead and move forward with what you believe is best".

## Success criteria

- SC-1: At 390px wide, eight horizontal tabs with the new option do not widen the page, and the active tab is in view on load and after a keyboard selection. (stated by the consumer)
- SC-2: At 390px wide, a ten-column table with the new option scrolls in its own box, by keyboard too, with no axe finding. (stated)
- SC-3: A table can place its own sort select, shown only while a sortable column is hidden, with its own words per column. (stated)
- SC-4: A table row can run a handler, by mouse and by keyboard, without being a link. (stated)
- SC-5: A table can use larger text and padding, align its outer columns with the heading above it, and sort without regard to case and accents; a sortable column can be told apart before it is sorted. (stated)
- SC-6: A long badge can be cut with an ellipsis; the trailing items of a `RecordRow` or `RecordCard` can drop to another line. (stated)
- SC-7: A `Card` title is not squeezed by its actions, and a 60-letter word stays inside a 200px card. (stated)
- SC-8: `AppShell` takes its breakpoint and a class for `<main>`; its phone drawer closes when the window passes the breakpoint and when the application reports a navigation. (stated)
- SC-9: `NavItem` draws no pill for `false` or `''` and fits a larger icon; a vertical `SectionNav` fills its column; the space under tabs and section links can be set; a capped page can start at the left; a hidden label in a scroll box does not widen the page. (stated)
- SC-10: An app that passes none of the new props renders as today, apart from V-1 to V-7 below, each of which is in a changeset. (the repository's rule)

## Non-goals

- Touch sizes and hit areas of any of these controls. They belong to the touch-sizes plan.
- Hiding a `0` badge: a recorded decision keeps it ([consumer-requests-of-december-2026-what-was-declined-or-chan](../decisions/consumer-requests-of-december-2026-what-was-declined-or-chan.md)).
- Choosing layouts by the width of a container instead of the window.
- Sticky first columns, column resizing, or cards in place of rows on a phone.
- Right-to-left scrolling of the tab strip to its active tab; `SectionNav` already documents this limit.
- A per-row opt-out for `onRowOpen` (OQ-1).

## Constraints

- No export, prop or prop value is renamed or removed ([prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md)); every new prop is optional.
- Every changeset is a `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)) and names a visible change in a sentence starting "Behaviour change:".
- The repository is public: tracked files say "a branded consumer" and carry no request numbers.
- No commit signature; stage by path; no `git stash`; no push without the maintainer's go-ahead for that batch.
- Layout is checked in a real browser: jsdom has none.

## Facts and assumptions

"Measured" means the independent design check ran it in Chrome on 2026-12-29, with the repository's stylesheet and `cn()`; the planner read the code but did not repeat the measurement.

- F-1: The strip that a vertical `Tabs` folds into is a padded scroller around the list; a horizontal `Tabs` has none. — `packages/ui/src/patterns/Tabs/tab-styles.tsx:89`, `packages/ui/src/patterns/Tabs/Tabs.tsx:145`
- F-2: `SectionNav` already scrolls its current link into view, in an effect, by offsets from a `relative` scroller. — `packages/ui/src/patterns/SectionNav/SectionNav.tsx:123`
- F-3: An uncontrolled change of tab re-renders Radix's parts, not `TabsList`, so an effect there does not run again. Radix spreads the caller's props after its own `data-state`, so a `TooltipTrigger asChild` around a `Tab` overwrites `data-state`; `aria-selected` stays right. — ran: the design check, in Chrome → watching `data-state` pulled the strip back on hover, watching `aria-selected` did not
- F-4: `useScrollTabStop` makes a scroller a Tab stop only while it overflows and holds nothing that takes focus. It is named by an id, or "Content". Four components use it. — `packages/ui/src/components/Dialog/useScrollTabStop.ts:67`, `packages/ui/src/patterns/WizardDialog/WizardDialog.tsx:17`
- F-5: The table's header sticks to the nearest scroller; inside a box with no height limit it no longer sticks to the page, and with a limit Shift+Tab can leave a row link under it. — measured; `packages/ui/src/patterns/DataTable/DataTable.tsx:470`
- F-6: `DataTableSortSelect` labels a column by its key when the header is not a string. — `packages/ui/src/patterns/DataTable/DataTableSortSelect.tsx:61`
- F-7: `forwardClickToControl` clicks the row's control without focusing it, so an overlay opened from another cell returns focus to `<body>`. — `packages/ui/src/utils/forward-click.ts:44`; measured with a `Drawer`
- F-8: A hidden cell still matches `:first-child` and `:last-child`. — ran: the design check, in Chrome → with the first column hidden, the visible first cell kept its 12px
- F-9: `EntityTable` passes every prop but `rowKey` to `DataTable`, through a type built with `Omit`. — `packages/shipit/src/data/EntityTable.tsx:21`
- F-10: `Badge` has two render paths, with and without `color`; its dot has no `shrink-0`, and shrank from 6px to 2.5px when the label was cut. — `packages/ui/src/components/Badge/Badge.tsx:80`; the shrinking is measured
- F-11: With media, status, a date and two buttons, a `RecordRow` at 390px gives its title 0px and overflows to 434px. A basis of `8rem` keeps the rows that work today on one line, where `12rem` drops a lone icon button; in a row narrower than about 380px a fuller one drops its button at `8rem` too. — ran: the design check, in Chrome → the widths above
- F-12: With a title basis of `8rem`, a 160 to 200px card with a short title and one icon button wraps, and does not today; with `min(8rem, 50%)` it stays on one line. — measured; `packages/ui/src/components/Card/Card.tsx:289`
- F-13: `useMediaQuery` returns `false` on the server, so hydration on a wide window looks like the window widening: a drawer that starts open closed itself on load. — `packages/ui/src/patterns/Tabs/useMediaQuery.ts:17`; measured
- F-14: `AppShell` returns focus to the phone bar's menu button, which is hidden once the rail shows. — `packages/ui/src/patterns/AppShell/AppShell.tsx:171`
- F-15: `NavItem` and three places in `NavBar` test a badge only for `null`. — `packages/ui/src/patterns/Sidebar/Sidebar.tsx:129`, `packages/ui/src/patterns/NavBar/NavBar.tsx:313`, `:419`, `:524`
- F-16: The configured `tailwind-merge` does not know `gap-(--x,12px)`; it does know `gap-[var(--x,12px)]`, which a caller's `gap-[24px]` replaces. — ran: `design-challenge-tables/cn.test.mjs` in the session's scratch folder
- F-17: A hidden absolutely positioned label widens the page only when the scroller is unpositioned and a positioned ancestor sits outside it. — ran: the design check, in Chrome → 1501px against 390px
- F-18: Baseline on `8d89a96`, uncached: 53 of 53 tasks pass; `@ship-it-ui/ui` has 157 test files and 3,171 tests, boards 289, markdown 850. — ran: `pnpm exec turbo run build test typecheck lint --force`
- A-1: `ResizeObserver` reports a strip that narrows when a phone rotates. — if wrong: the active tab is out of view after a rotation — settled by: T2's Chrome check
- A-2: A `change` listener on `matchMedia` fires when Playwright resizes the page. — if wrong: the check cannot see the drawer close — settled by: T10

## Approach

| Option                                                                                   | Meets the success criteria?                       | Effort | Main risk                                        | Reversibility     | Verdict                |
| ---------------------------------------------------------------------------------------- | ------------------------------------------------- | ------ | ------------------------------------------------ | ----------------- | ---------------------- |
| A. Extend each component with optional props, sharing the two scrolling hooks that exist | Yes                                               | L      | several small visible changes                    | a revert per card | chosen                 |
| B. Scroll tabs and tables always                                                         | Yes, SC-1 and SC-2                                | M      | clips and re-anchors sticky headers in every app | a revert          | rejected: breaks SC-10 |
| C. A separate `ScrollArea` that callers wrap around things                               | Not SC-1: nothing brings the active tab into view | M      | every caller has to know to use it               | a revert          | rejected               |

- **Chosen:** A. **Deciding factor:** SC-10: an existing table or tab row must not change.
- **Builds on:** `foldableScrollerClasses`, `SectionNav`'s reveal effect, `useScrollTabStop`, `DataTableSortSelect`, `forwardClickToControl`, `focusQuietly`, and the runner in `apps/docs-site/scripts/overlay-check.mjs`.
- **Reverses two earlier choices:** the plan `component-behaviour-additions` left out a sort control built into the table and scrolling for horizontal tabs. Both would have changed every table and every `Tabs` then; as options they do not. The plan `app-shell-and-section-navigation` left the drawer open on a widening window to avoid a media query in script; T10 adds one listener, only while the drawer is open.
- **`AppShell` uses a map of classes, not a data attribute:** the pattern `layout-that-changes-at-a-breakpoint` suits a layout spread over many parts. Here four elements change, and a map of full class names is shorter.
- **Order:** T1 first. The table cards T4 to T7 run one after another, as do T2 and T3. The rest run beside them.

Visible changes for an app that changes nothing:

- V-1 Every sortable column header shows a quiet sort mark before it is sorted, so those headers are a little wider.
- V-2 The header of a `Card` wraps. Actions drop below the title when they would leave it less than 8rem, or less than half of a narrow card. That includes a short title that fitted beside them: "API" with two small buttons in a 280px card is on one line today and takes two afterwards. A word too long for the card breaks in a `Card` or `CardLink` title.
- V-3 A vertical `SectionNav` fills the width it is given, so its line and its current mark move to the edge of that width. In a wide parent that stretches it, that is the parent's far edge.
- V-4 `AppShell`'s phone drawer closes when the window grows past the breakpoint.
- V-5 `NavItem` and `NavBar` draw no pill for a badge of `false` or `''`.
- V-6 An icon wider than 14px in a `NavItem`, or in a group button of a vertical `NavBar`, takes its own width, so its label moves, and labels no longer line up in a list that mixes icon sizes.
- V-7 The folded strip of a vertical `Tabs` brings its active tab into view, as `SectionNav` does, and both do so again when their width changes, such as when a phone is rotated.

## Risks and rollback

| Risk                                                                    | Why it matters                              | Handled by                                               | How we would notice              |
| ----------------------------------------------------------------------- | ------------------------------------------- | -------------------------------------------------------- | -------------------------------- |
| Moving `useScrollTabStop` breaks the dialogs that use it                | Long text is out of reach by keyboard again | T4 runs the overlay Chrome script                        | `text-scrolls-by-keyboard` fails |
| Bringing the active tab into view fights a person who scrolls the strip | The strip jumps back under the finger       | T2 reacts only to a changed selection or a changed width | AC-1                             |
| The drawer closes itself on load                                        | The navigation cannot start open            | T10 listens for a change and never reads the first value | AC-9                             |

- **Rollback:** revert the commit of the card concerned. Nothing persists outside the package.
- **Migration:** N/A — no data, state or schema.

## Specification

### Requirements

- FR-1: A horizontal `Tabs` takes `overflow="scroll"`: the list scrolls sideways in its own box, and the active tab is brought into view on mount, when the selection changes and when the strip's width changes. The folded strip of a vertical `Tabs` does the same. (SC-1)
- FR-2: `DataTable` takes `overflow="scroll"` and `scrollerClassName`. The box is a named Tab stop only while it overflows and holds nothing that takes focus. (SC-2)
- FR-3: `DataTable` takes `sortSelect`; a column takes `label` and `sortLabels`; `DataTableSortSelect` honours both. (SC-3)
- FR-4: `DataTable` takes `onRowOpen`, called for a click on the row or on the button in its link cell. (SC-4)
- FR-5: `DataTable` takes `size`, `flush` and `sortSensitivity`. (SC-5)
- FR-6: An unsorted sortable header shows a quiet mark that takes the room the arrow takes. (SC-5)
- FR-7: `Badge` takes `truncate`; `RecordRow` and `RecordCard` take `wrap`. (SC-6)
- FR-8: The header of `Card` wraps, and the titles of `Card` and `CardLink` break a long word. (SC-7)
- FR-9: `AppShell` takes `collapseBelow`, `mainClassName` and `currentPath`, and closes its drawer when the window grows past the breakpoint. (SC-8)
- FR-10: `NavItem` and `NavBar` draw no pill for `false` and `''`, and `NavItem`'s icon slot grows with its icon. (SC-9)
- FR-11: `--strip-space` sets the space under `Tabs`' list and under a row of `SectionNav`; a vertical `SectionNav` fills its width; `PageContainer` takes `align`. (SC-9)
- FR-12: Each scroll box the card names is positioned (`relative`), so that a hidden label inside it cannot widen the page. (SC-9)
- FR-13: Each visible change is in a changeset, and the docs pages describe the new behaviour. (SC-10)
- FR-14: A Chrome script checks the layouts jsdom cannot see, and each of its checks was seen failing. (SC-1, SC-2, SC-3, SC-5, SC-6, SC-7, SC-8, SC-9)

### Acceptance criteria

- AC-1 (FR-1): tests: with `overflow="scroll"` the list sits in one scroller, and without it no wrapper renders; a change of `aria-selected`, controlled or not, moves the strip; a change of `data-state` alone does not. Chrome check `tabs-scroll` prints `ok`.
- AC-2 (FR-2): tests: the scroller is a `group` named by the caption when it overflows and holds nothing focusable, and has no `tabindex` when it holds a sort button; axe finds nothing in either; `ref` and `className` stay on the table. Chrome check `table-scroll` prints `ok`.
- AC-3 (FR-3): tests: the select renders only when a sortable column has `hideBelow`; `sortLabels` gives two options that set the column and the direction; `label` names a column whose header is not text; a column key holding a colon works. Chrome check `table-sort-select` prints `ok`.
- AC-4 (FR-4): tests: a click on another cell, on the button, and Enter on the button each call `onRowOpen` once with the row; a click on the checkbox cell or on a control in a cell does not; an overlay opened that way returns focus to the row's button; with `rowHref` too, the link is rendered and development warns.
- AC-5 (FR-5): tests: `size="lg"` changes the text and padding classes; `sortSensitivity="base"` leaves "Émile" and "emile" in the order they came; the default order is unchanged. Chrome check `table-flush` prints `ok`.
- AC-6 (FR-6): tests: every sortable header holds a mark hidden from assistive technology, whose slot has the same width class sorted and unsorted; a column without `accessor` has none.
- AC-7 (FR-7): tests: `truncate` puts the label in a truncating element on both render paths, with the dot and icon `shrink-0`; without the new props the markup is unchanged. Chrome check `record-wrap` prints `ok`.
- AC-8 (FR-8): Chrome check `card-title` prints `ok`: at 390px a card with a title, a badge, a sentence and one button action shows its title on one line; a 200px card keeps a 60-letter word inside; a 160px card with "Deploys" and one icon button keeps its header on one line.
- AC-9 (FR-9): tests: each `collapseBelow` value gives its classes and the default gives today's; the drawer closes on a `change` event of the media query and calls `onNavOpenChange(false)` once; `defaultNavOpen` on a wide window stays open on load; a changed `currentPath` closes it, and its first value does not; nothing throws without `matchMedia`; `matchMedia` is not called while the drawer is closed. Chrome check `shell-widens` prints `ok`.
- AC-10 (FR-10): tests: `false` and `''` draw no pill and no `badgeLabel` words, `0` draws "0", in `NavItem` and in each place `NavBar` draws a badge; the icon slot has `min-w-[14px]` and `shrink-0`.
- AC-11 (FR-11): tests: a caller's `gap-*` on `Tabs` and `pb-*` on `SectionNav` replace the default classes; `align="start"` drops the centring. Chrome check `section-nav-column` prints `ok`.
- AC-12 (FR-12): Chrome check `hidden-label` prints `ok`: a 1px absolutely positioned label at the far end of a 1500px child of the thumbnail strip does not widen the preview pane around it.
- AC-13 (FR-13): `pnpm exec changeset status` lists the packages changed and nothing above `patch`; `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0 after a docs build.
- AC-14 (FR-14): T1's run prints `FAIL card-title` and `FAIL section-nav-column`; each later card that adds a check reports the `FAIL` line it printed before the change or, for a new option, with the option taken out of the example.

### Non-functional targets

N/A — no performance, capacity or availability target applies.

### Interfaces and data shapes

- `TabsProps`: `overflow?: 'visible' | 'scroll'`.
- `DataTableProps<T>`: `overflow?: 'visible' | 'scroll'`, `scrollerClassName?: string`, `sortSelect?: boolean`, `onRowOpen?: (row: T) => void`, `size?: 'md' | 'lg'`, `flush?: boolean`, `sortSensitivity?: 'variant' | 'base'`.
- `DataTableColumn<T>`: `label?: string`, `sortLabels?: { asc: string; desc: string }`.
- `BadgeProps`: `truncate?: boolean`. `RecordRowProps` and `RecordCardProps`: `wrap?: boolean`.
- `AppShellProps`: `collapseBelow?: 'sm' | 'md' | 'lg'`, `mainClassName?: string`, `currentPath?: string`.
- `PageContainerProps`: `align?: 'center' | 'start'`.
- CSS variable `--strip-space`: any length; 12px under an underline `Tabs`, 0 under a pill `Tabs` and a `SectionNav` when unset.
- Internal: `useRevealInStrip` in `packages/ui/src/patterns/Tabs/useRevealInStrip.ts`; `useScrollTabStop` moves to `packages/ui/src/hooks/useScrollTabStop.ts` and is not exported from the package.
- `apps/docs-site/scripts/layout-check.mjs [--only a,b]`: one `ok` or `FAIL` line per check; exit 0 when all pass, else 1.

### Edge cases

| Case                                                         | Expected behaviour                                                   | Covered by |
| ------------------------------------------------------------ | -------------------------------------------------------------------- | ---------- |
| A person scrolls the strip, then hovers a tab with a tooltip | The strip stays where it is                                          | AC-1       |
| A table that overflows and has sort buttons                  | No extra Tab stop: moving to a control scrolls the box               | AC-2       |
| `stickyHeader` with `overflow="scroll"`                      | The header sticks to the box, which needs a height limit; documented | T4         |
| Every sortable column is visible at every width              | `sortSelect` renders nothing                                         | AC-3       |
| Only some of the leading columns can be hidden, with `flush` | The first cell that shows is flush at each width                     | AC-5       |
| A row whose link cell is blank, with `onRowOpen`             | No button, and the row is not clickable, as with `rowHref`           | T6         |
| A controlled `navOpen` that the application keeps `true`     | One call per crossing; the drawer stays as the application says      | AC-9       |
| The drawer closes because the window widened                 | Focus goes to the rail, not to the page                              | AC-9       |
| `--strip-space` set on a `Tabs` that holds other tabs        | It is inherited by them; documented                                  | T3         |
| Concurrent, malformed or permission-denied input             | Out of scope: no new input surface                                   | —          |

## Verification

- **Setup:** `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). The Chrome scripts need a docs build (`pnpm exec turbo run build --filter=docs-site`) and Google Chrome.
- **Commands:** build `pnpm build` · test `pnpm test` · typecheck `pnpm typecheck` · lint `pnpm lint` · format `pnpm format:check` — root `package.json`.
- **Baseline:** F-18. `pnpm format:check` in the maintainer's own checkout reports one untracked private file; a fresh checkout has none.
- **Final check:** on the execution branch, the executor runs `pnpm exec turbo run build test typecheck lint --force`, `pnpm format:check` and `pnpm exec changeset status`, then `layout-check.mjs`, `overlay-check.mjs` and `picker-check.mjs` in `apps/docs-site/scripts`, all printing `ok`. SC-1, SC-2, SC-3 and SC-5 to SC-9 are shown by the layout checks and their tests, SC-4 by AC-4, SC-10 by the unchanged existing tests and AC-13. Still to be shown by a person: Safari and Firefox, a real phone (swiping the strip and the table, rotating it), and a screen reader on a scrolling table.

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root; run any command with an unquoted glob or a loop under `bash -c '…'`.
- Tests need built dependencies: `pnpm exec turbo run test --filter=<package>` builds them first. To run one file: `pnpm exec turbo run build --filter=@ship-it-ui/ui^... && pnpm --filter @ship-it-ui/ui exec vitest run <path inside packages/ui>`. Do not run a docs build and the ui tests as two commands at once: both write `packages/ui/dist`.
- Tests use vitest with explicit imports, React Testing Library, `userEvent`, and `vitest-axe` where the file already does. Write the new tests first, run them on the unchanged code and say in your report which failed. Find elements by role and name. jsdom has no layout and loads no Tailwind CSS: stub sizes on the element, as `packages/ui/src/components/Dialog/Drawer.test.tsx` and `packages/ui/src/patterns/SectionNav/SectionNav.test.tsx` do, and assert class tokens.
- eslint-plugin-react-hooks v7 is strict here: do not read or write a ref during render, and do not set state in an effect to follow a prop; keep the previous value in state and compare during render ([derive-during-render-stale-clear](../patterns/derive-during-render-stale-clear.md)).
- Components: `className` merged with `cn`; semantic token classes only; logical properties (`ps-`, `start-`) in new classes. Write a class that reads a CSS variable with brackets, `gap-[var(--x,12px)]`, because the configured `tailwind-merge` does not know the parenthesis form. Spacing steps 5, 6 and 8 are 22, 28 and 40px here: for a fixed size write a bracket value. Write responsive classes out in full, never built from a variable, or Tailwind does not generate them.
- Every new prop is optional and has a JSDoc comment (the docs props tables are built from them). Remove or rename no export, prop or value. An app that passes none of the new props must get today's markup and classes, except where the card names a visible change.
- An example is `apps/docs-site/examples/<component>/<name>.tsx` with `'use client'` and a default export, shown on its docs page with `<LivePreview example="<component>/<name>" />`. After a docs build, `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0.
- A Chrome check is a module `apps/docs-site/scripts/layout-checks/<name>.mjs` that exports `name` and an async `run(page, helpers)`, like those in `apps/docs-site/scripts/overlay-checks/`. `layout-check.mjs` finds the modules in that folder by itself. Run it on a fresh docs build: `node apps/docs-site/scripts/layout-check.mjs --only <name>`. Show each new check failing first, on the unchanged component or with the new option taken out of its example, and put that `FAIL` line in your report. Never loosen what a check requires to make it pass. An example on a docs page sits in a pane, `.docs-preview`, that scrolls sideways by itself below 768px, so the document stays as wide as the window whatever the example does. To check that something does not widen the page, require the pane's `scrollWidth` to be no more than its `clientWidth`.
- A changeset is a new file `.changeset/<name>.md`: `---`, one line `'<package>': patch` per package, `---`, a blank line, then plain sentences for someone using the component. Start a visible change with "Behaviour change:".
- The repository is public: name no consumer or outside product, and no request number. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- No new dependency. Format what you touch: `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it. Do not edit `docs/agent/`, `.private/` or files outside your card. Stage by path; never `git add -A` or `git add .`; never `git stash`.

### T1 — A Chrome script for layouts, failing on today's card and section nav

- **Depends on:** none
- **Covers:** FR-14, AC-14
- **Files:** `apps/docs-site/scripts/page-checks.mjs` (new), `apps/docs-site/scripts/overlay-check.mjs` (modify), `apps/docs-site/scripts/layout-check.mjs` (new), `apps/docs-site/scripts/layout-checks/card-title.mjs` (new), `apps/docs-site/scripts/layout-checks/section-nav-column.mjs` (new), `apps/docs-site/examples/card/narrow.tsx` (new), `apps/docs-site/examples/section-nav/in-a-column.tsx` (new), `apps/docs-site/app/(docs)/components/card/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/section-nav/page.mdx` (modify)
- **Do:** Move what `apps/docs-site/scripts/overlay-check.mjs` does apart from its list of checks (the server, the browser set-up, the helpers, the argument parsing, the reporting) into `apps/docs-site/scripts/page-checks.mjs`, as one exported function that takes the script's name and its checks. `overlay-check.mjs` keeps its header comment, its imports and its ordered list, and prints exactly what it prints today. Leave `picker-check.mjs` alone.
  - `layout-check.mjs` calls the same function with every module in `layout-checks/`, read with `readdir` and sorted by name, so a later task adds a check by adding a file. A module without `name` or `run` is an error that names the file.
  - `apps/docs-site/examples/card/narrow.tsx`, section "In a narrow space" on the Card page: a `Card` titled "Deploy pipeline" with a `Badge` and a sentence as its content and one button "Configure" in `actions`; in a 200px wide box a `Card` whose title is one 60-letter word; in a 160px wide box a `Card` titled "Deploys" with one `IconButton` in `actions`; and in a 280px wide box a `Card` titled "Release checklist" with two buttons, "Mark as done" and "Send back", in `actions`. Give each box a `data-testid`.
  - `apps/docs-site/examples/section-nav/in-a-column.tsx`, section "In a fixed column" on the Section nav page: a vertical `SectionNav` with the links "General", "Members" and "Billing" in a grid whose first column is 192px.
  - `card-title` (390 by 844): the title "Deploy pipeline" is one line high; the 60-letter word's text lies inside its card (measure the text with a `Range`); the header of the 160px card is one line high; in the 280px card the title is one line high and both buttons lie inside the card.
  - `section-nav-column` (1280 by 900): the list's end edge is within 1px of the end of its 192px column.
- **Verify:** `pnpm exec turbo run lint typecheck build --filter=docs-site` → passes; `node apps/docs-site/scripts/overlay-check.mjs` → 14 lines, all `ok`, exit 0; `bash -c 'node apps/docs-site/scripts/layout-check.mjs; echo "exit $?"'` → `FAIL card-title`, `FAIL section-nav-column`, `exit 1`
- **Kind:** test · **Size:** M · **Reversibility:** safe

### T2 — Horizontal tabs that scroll, with the active tab in view

- **Depends on:** T1
- **Covers:** FR-1, FR-13, AC-1
- **Files:** `packages/ui/src/patterns/Tabs/Tabs.tsx` (modify), `packages/ui/src/patterns/Tabs/tab-styles.tsx` (modify), `packages/ui/src/patterns/Tabs/useRevealInStrip.ts` (new), `packages/ui/src/patterns/Tabs/Tabs.test.tsx` (modify), `packages/ui/src/patterns/SectionNav/SectionNav.tsx` (modify), `packages/ui/src/patterns/SectionNav/SectionNav.test.tsx` (modify), `apps/docs-site/examples/tabs/scrolling.tsx` (new), `apps/docs-site/scripts/layout-checks/tabs-scroll.mjs` (new), `apps/docs-site/app/(docs)/patterns/tabs/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/section-nav/page.mdx` (modify), `.changeset/tabs-that-scroll.md` (new)
- **Do:** Add `overflow?: 'visible' | 'scroll'` to `TabsProps`, default `'visible'`. With `'scroll'` on a horizontal `Tabs`, `TabsList` puts its list in the scroller that the folded strip of a vertical `Tabs` uses already (`foldableScrollerClasses`, `foldableListClasses`, `foldableTabClasses` in `tab-styles.tsx`), and the root gets `min-w-0`. It works for both variants and beside `actions`. On a vertical `Tabs` it has no effect; `collapseBelow` already scrolls. Pass it through the Tabs context. A `Tabs` without it renders exactly today's markup: the existing tests "renders no data-tabs-layout and no tabs-vertical classes, and no wrapper around the list" and "never calls matchMedia for a horizontal Tabs or a plain vertical one" stay as they are.
  - Move `relative` into `foldableScrollerClasses`, and drop it where `SectionNav` adds it.
  - `useRevealInStrip` (internal): the effect in `SectionNav.tsx` that centres the current link, taken out so both can use it, with the same arithmetic by `offsetLeft` and no `scrollIntoView`. `SectionNav` keeps its triggers (`value` and the item ids).
  - In `Tabs`, a change of an uncontrolled tab does not re-render `TabsList`, so watch the list with a `MutationObserver` on `aria-selected` (`subtree`, `attributeFilter: ['aria-selected']`) and on added or removed tabs, and reveal `[role="tab"][aria-selected="true"]`. Do not watch `data-state`: a tooltip trigger wrapped around a tab writes its own there, and hovering it would pull the strip back.
  - In both, also reveal when the scroller's width changes, with a `ResizeObserver` where there is one: a rotated phone and a folding column change it. Compare the width with the last one, so nothing moves when only the content changed.
  - This gives the folded strip of a vertical `Tabs` the same reveal, a visible change.
  - Example `tabs/scrolling`: eight tabs with names of one or two words, `overflow="scroll"`, the seventh selected at the start. Docs: a section "More tabs than fit" with it, saying the root must be allowed to shrink inside a flex or grid parent.
  - Check `tabs-scroll` (390 by 844): the preview pane does not scroll sideways; the selected tab lies inside the strip on load; after End and after Home, so does the tab now selected; the strip does not scroll up and down; set to `scrollLeft = 0`, it stays there while the pointer moves over a tab; after the window goes from 844 to 390 wide the selected tab is in view.
  - Changeset: the option, and "Behaviour change:" the folded strip of a vertical `Tabs` brings its active tab into view, and that strip and a row of `SectionNav` do so again when their width changes. Say the same on the Section nav page, under "A long row", and in the component's comment, which list when it happens.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only tabs-scroll` → `ok tabs-scroll`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T3 — Space under a strip, and a section nav that fills its column

- **Depends on:** T2
- **Covers:** FR-11, FR-13, AC-11
- **Files:** `packages/ui/src/patterns/Tabs/Tabs.tsx` (modify), `packages/ui/src/patterns/Tabs/Tabs.test.tsx` (modify), `packages/ui/src/patterns/SectionNav/SectionNav.tsx` (modify), `packages/ui/src/patterns/SectionNav/SectionNav.test.tsx` (modify), `packages/ui/src/patterns/PageContainer/PageContainer.tsx` (modify), `packages/ui/src/patterns/PageContainer/PageContainer.test.tsx` (modify), `apps/docs-site/app/(docs)/patterns/tabs/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/section-nav/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/page-container/page.mdx` (modify), `.changeset/strip-space-section-nav-width-and-page-align.md` (new)
- **Do:** Three small layout changes.
  - `--strip-space`: in `Tabs`, `gap-3` of the underline variant becomes `gap-[var(--strip-space,12px)]`, and the pill variant gets `gap-[var(--strip-space,0px)]`. A `SectionNav` drawn as a row gets `pb-[var(--strip-space,0px)]`, with `tabs-vertical:[--strip-space:0px]` when it can be a column: not `tabs-vertical:pb-0`, which would beat a caller's own `pb-*` or `p-*` there. A nav that is always a column gets neither class. The vertical layout of `Tabs` keeps its `tabs-vertical:gap-6`. A caller's `gap-*` or `pb-*` class still wins: test it through `className`. Docs, on both pages: set it once on `:root`, or on a wrapper, to space every strip alike; it is inherited, so a value set on one `Tabs` reaches tabs inside its panels.
  - A vertical `SectionNav` is as wide as its longest link, so in a wider column its line stands in the middle. Make the list grow to the width of the nav (`tabs-vertical:flex-1`), and the scroller around it too when `collapseBelow` is given. Put these classes in `SectionNav.tsx`: `verticalListClasses` and `foldableListClasses` are shared with `Tabs`, which must not change.
  - `PageContainer` takes `align?: 'center' | 'start'`, default `'center'`. `'start'` replaces `mx-auto` with `me-auto`, so a capped page lines up with a full-width one.
  - Changeset: the variable and `align`; "Behaviour change:" a vertical `SectionNav` fills the width of its parent, so give the parent a width if the line should stay beside the links.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only section-nav-column,tabs-scroll` → both `ok`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T4 — A table that scrolls in its own box

- **Depends on:** T1
- **Covers:** FR-2, FR-13, AC-2
- **Files:** `packages/ui/src/components/Dialog/useScrollTabStop.ts` (delete), `packages/ui/src/components/Dialog/useScrollTabStop.test.tsx` (delete), `packages/ui/src/hooks/useScrollTabStop.ts` (new), `packages/ui/src/hooks/useScrollTabStop.test.tsx` (new), `packages/ui/src/components/Dialog/Dialog.tsx` (modify), `packages/ui/src/components/Dialog/AlertDialog.tsx` (modify), `packages/ui/src/components/Dialog/Drawer.tsx` (modify), `packages/ui/src/patterns/WizardDialog/WizardDialog.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.test.tsx` (modify), `apps/docs-site/examples/data-table/scrolling.tsx` (new), `apps/docs-site/scripts/layout-checks/table-scroll.mjs` (new), `apps/docs-site/app/(docs)/patterns/data-table/page.mdx` (modify), `.changeset/tables-that-scroll.md` (new)
- **Do:** Move `useScrollTabStop` and its test to `packages/ui/src/hooks/` with `git mv` and change the four imports. Do not export it from the package. Its fallback name "Content" becomes an optional second argument, so a table without a caption can be called "Table"; the dialogs keep "Content". Word its comment for any scroller, not only overlays.
  - `DataTable` takes `overflow?: 'visible' | 'scroll'` (default `'visible'`) and `scrollerClassName?: string`. With `'scroll'` the table sits in `div.relative.overflow-x-auto` inside one outer `div`, which a later task also uses for a sort select. Give the outer `div` `w-full min-w-0`, and test for both classes: without them a table in a grid or a flex row widens the page and its box never scrolls, and the preview pane is a flex row. `ref` and `className` stay on the `<table>`. Without it no wrapper renders. Spread the hook's result on the scroller and give `<caption>` an `id` for its name.
  - The hook is called on every render; without `'scroll'` its `ref` is attached to nothing.
  - A row link's focus ring is 3px outside the link and the scroller would clip it at the edges: give the scroller `-my-[3px] -ms-[3px] py-[3px] ps-[3px]`. Leave the end edge alone: a negative margin there widens the page by 3px when the table reaches the window's edge.
  - `stickyHeader` inside the scroller sticks to the scroller, so it needs a height limit there. When both are set add `scroll-pt-[40px]`, so a row link reached with Shift+Tab is not left under the header.
  - Example `data-table/scrolling`: ten columns with a caption, no sortable column and no link, `overflow="scroll"` and `className="min-w-[80rem]"`; and a second table with sort buttons.
  - Docs, a section "A wide table": the option; `min-w-*` on `className` so that cells keep their width before the box scrolls; `stickyHeader` with `scrollerClassName="max-h-[…]"`.
  - Check `table-scroll` (390 by 844): the preview pane does not scroll sideways; Tab reaches the first box, and ArrowRight scrolls it; the second box is not a Tab stop, and with focus on its first sort button ArrowRight scrolls it.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --filter=@ship-it-ui/shipit` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only table-scroll && node apps/docs-site/scripts/overlay-check.mjs` → every line `ok`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T5 — A sort select the table places itself

- **Depends on:** T4
- **Covers:** FR-3, FR-13, AC-3
- **Files:** `packages/ui/src/patterns/DataTable/DataTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTableSortSelect.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.test.tsx` (modify), `apps/docs-site/examples/data-table/sort-select.tsx` (new), `apps/docs-site/scripts/layout-checks/table-sort-select.mjs` (new), `apps/docs-site/app/(docs)/patterns/data-table/page.mdx` (modify), `.changeset/tables-place-their-own-sort-select.md` (new)
- **Do:** A sortable column with `hideBelow` cannot be sorted while it is hidden, unless the caller places a `DataTableSortSelect` and wires it up.
  - Columns take `label?: string`, the text for a header that is not a string (used by the select; the header itself is unchanged), and `sortLabels?: { asc: string; desc: string }`, such as "Oldest first" and "Newest first".
  - `DataTableSortSelect` uses `label`, then a string header, then the key. A column with `sortLabels` gives two options, one per direction; others keep one. Give options the index of the choice as their value, not a joined key and direction, since a key may hold any character. Keep the direction button for every column, so the row does not jump. `onSortChange` gets the same shape as today.
  - `DataTable` takes `sortSelect?: boolean`. It renders a `DataTableSortSelect` above the table, outside the scroller, in the outer `div` from the previous task (which now renders for either prop), driven by the table's own sort state, controlled or not. It shows only below the widest `hideBelow` among the sortable columns, with a static map of full class names (`sm:hidden`, `md:hidden`, `lg:hidden`, `xl:hidden`), and is not rendered when no sortable column has `hideBelow`. Space it 12px from the table with a margin on the select's row, which disappears with it.
  - Docs, under "Small screens": the prop, the two column fields, and that a separate `DataTableSortSelect` is for placing the control elsewhere. Update the comment on `hideBelow`.
  - Check `table-sort-select`: at 390px the select shows and "Newest first" reorders the rows; at 1280px it is hidden.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --filter=@ship-it-ui/shipit` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only table-sort-select,table-scroll` → both `ok`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T6 — Rows that open something without a link

- **Depends on:** T5
- **Covers:** FR-4, FR-13, AC-4
- **Files:** `packages/ui/src/patterns/DataTable/DataTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.test.tsx` (modify), `apps/docs-site/examples/data-table/row-open.tsx` (new), `apps/docs-site/app/(docs)/patterns/data-table/page.mdx` (modify), `.changeset/table-rows-that-open.md` (new)
- **Do:** Add `onRowOpen?: (row: T) => void`, for a row that opens a drawer or a dialog. It works as `rowHref` does, with a native `<button type="button">` in place of the link: the same cell (`rowLinkColumn`), the same clicks on the rest of the row passed on, the same exceptions (the checkbox cell, controls in cells, modified clicks, text selection), and no button in a row whose cell is blank. The button looks like the row link and keeps the cell's alignment and wrapping.
  - Focus the button with `focusQuietly` (`packages/ui/src/utils/quiet-focus.ts`) before its click is forwarded. Overlays return focus to what had it when they opened; without this, a drawer opened by a click on another cell returns focus to the page. Do it in `DataTable`, only when the click is really forwarded; do not change what `forwardClickToControl` does for records.
  - With both props `rowHref` wins, and development warns once. The types stay an interface: a union would break callers that extend `DataTableProps`, such as `EntityTable`.
  - Code gated on `rowHref` has to consider both props: `data-row-select`, the development checks and their wording, and the check for a nested control, which for `onRowOpen` looks for a link or a `button` inside. A `rowHref` table gets no new warning.
  - Example `data-table/row-open`: a table whose rows open a `Drawer`. Docs: a section "Rows that open something", saying to use `rowHref` when the record has an address, and that every row opens.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --filter=@ship-it-ui/shipit` → passes; `pnpm exec turbo run build --filter=docs-site` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T7 — Table size, flush edges, sort sensitivity and a quiet sort mark

- **Depends on:** T6
- **Covers:** FR-5, FR-6, FR-13, AC-5, AC-6
- **Files:** `packages/ui/src/patterns/DataTable/DataTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.test.tsx` (modify), `apps/docs-site/examples/data-table/flush.tsx` (new), `apps/docs-site/scripts/layout-checks/table-flush.mjs` (new), `apps/docs-site/app/(docs)/patterns/data-table/page.mdx` (modify), `apps/docs-site/app/(docs)/shipit/entity-table/page.mdx` (modify), `.changeset/table-size-flush-and-sort-marks.md` (new)
- **Do:**
  - `size?: 'md' | 'lg'`, default `'md'`, which is today's look. `'lg'` uses `text-body` and `px-4 py-[14px]` in body cells, `px-4` in header cells, in placeholder rows and in the empty row too. Say in its comment that it is not density: touch sizes come from `data-density`.
  - `flush?: boolean`: no outer padding on the first and last cell of each row, header included. `first:` and `last:` do not work, because a hidden cell still counts as the first child. Work it out per column: a column is flush at the start if every column before it has `hideBelow`; if there are any, it gets its start padding back from the smallest of their breakpoints up. The same from the end. With `selectable`, the checkbox cell is the first, and follows the same rule at its end when every column can be hidden. Use `ps-0` and `pe-0` with static maps of full class names for each breakpoint and size.
  - `sortSensitivity?: 'variant' | 'base'`, default `'variant'`, today's order. `'base'` ignores case and accents, through a second module-level `Intl.Collator`.
  - A sortable header that is not sorted shows the icon `sort` (`IconGlyph` from `@ship-it-ui/icons`), dim and `aria-hidden`; a sorted one keeps its arrow. Put both in a slot of one fixed width, so sorting moves nothing. In a right-aligned column the slot goes before the text, so the header still ends where its numbers end.
  - Example and check `table-flush`: a flush table under a heading whose first column hides below `md`; at 390px and at 1280px the first visible cell's text starts within 1px of the heading's.
  - Entity table page: one line that it takes every `DataTable` prop.
  - Changeset: the three props; "Behaviour change:" every sortable header shows a quiet sort mark, which makes it a little wider.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --filter=@ship-it-ui/shipit` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only table-flush,table-scroll,table-sort-select` → all `ok`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T8 — Badges that truncate and records whose actions wrap

- **Depends on:** T1
- **Covers:** FR-7, FR-13, AC-7
- **Files:** `packages/ui/src/components/Badge/Badge.tsx` (modify), `packages/ui/src/components/Badge/Badge.test.tsx` (modify), `packages/ui/src/patterns/RecordRow/RecordRow.tsx` (modify), `packages/ui/src/patterns/RecordRow/RecordRow.test.tsx` (modify), `packages/ui/src/patterns/RecordCard/RecordCard.tsx` (modify), `packages/ui/src/patterns/RecordCard/RecordCard.test.tsx` (modify), `apps/docs-site/examples/badge/truncated.tsx` (new), `apps/docs-site/examples/record-row/wrapping.tsx` (new), `apps/docs-site/scripts/layout-checks/record-wrap.mjs` (new), `apps/docs-site/app/(docs)/components/badge/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/record-row/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/record-card/page.mdx` (modify), `.changeset/badges-truncate-and-records-wrap.md` (new)
- **Do:**
  - `Badge` takes `truncate?: boolean`. The label then sits in a `span` with `min-w-0 truncate`, the badge gets `min-w-0 max-w-full`, and the dot and the icon get `shrink-0`, or they shrink with it. Do it on both render paths (with and without `color`). Without the prop the markup is today's. Docs: the parent has to limit the width; in a table cell give the badge a `max-w-*` class.
  - `RecordRow` and `RecordCard` take `wrap?: boolean`. The row (for the card, its header row) gets `flex-wrap`, the text block `grow basis-[8rem]` in place of `flex-1`, the status slot `min-w-0 max-w-full` in place of `shrink-0`, and the actions `ms-auto max-w-full flex-wrap`, so that they stay at the end when they drop. The trailing items drop from the last one on. 8rem was measured: 12rem drops a single icon button at 390px, where the row works today.
  - Example `record-row/wrapping`, shown on both record pages: at full width of its box, a row and a card with media, a status, a date (the row) and two buttons, and a row whose status is a long `Badge truncate`.
  - Check `record-wrap` (390 by 844): each title is at least 100px wide, every button lies inside its record, and the long badge lies inside its row.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only record-wrap` → `ok record-wrap`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T9 — A card's header wraps

- **Depends on:** T1
- **Covers:** FR-8, FR-13, AC-8
- **Files:** `packages/ui/src/components/Card/Card.tsx` (modify), `packages/ui/src/components/Card/Card.test.tsx` (modify), `apps/docs-site/app/(docs)/components/card/page.mdx` (modify), `.changeset/card-headers-wrap.md` (new)
- **Do:** In `Card`, the header row gets `flex-wrap`; the title, in both branches (`titleAs` and the plain `div`), swaps `flex-1` for `min-w-0 grow basis-[min(8rem,50%)] wrap-break-word`; the actions get `max-w-full flex-wrap`. The `50%` keeps a small card with a short title and one icon button on one line, which plain `8rem` does not. In `CardLink`, both title branches get `min-w-0 wrap-break-word`. Do not use `wrap-anywhere`: it lets ordinary words break when the title is a flex row, or when the card is an item in one. A card with no title keeps its actions where they are today. Docs: under the example "In a narrow space", say what wraps. Changeset, both as "Behaviour change:": the actions drop below the title when they would leave it less than 8rem, or less than half of a narrow card, also when the title is shorter than that; and a word too long for the card breaks.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only card-title` → `ok card-title`
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T10 — The shell's breakpoint, main class and drawer

- **Depends on:** T1
- **Covers:** FR-9, FR-12, FR-13, AC-9
- **Files:** `packages/ui/src/patterns/AppShell/AppShell.tsx` (modify), `packages/ui/src/patterns/AppShell/AppShell.test.tsx` (modify), `apps/docs-site/scripts/layout-checks/shell-widens.mjs` (new), `apps/docs-site/app/(docs)/patterns/app-shell/page.mdx` (modify), `.changeset/app-shell-breakpoint-and-drawer.md` (new)
- **Do:**
  - `collapseBelow?: 'sm' | 'md' | 'lg'`, default `'md'`: below it the bar and the drawer, from it up the rail. Four elements carry `md:` classes: the root, the header, the rail and `<main>`. Use one static map of full class names; `md` gives today's classes exactly.
  - `mainClassName?: string`, merged onto `<main>`.
  - `currentPath?: string`: when it changes from one string to another, the drawer closes, for a navigation that was not a click on a link in it. Close from an effect keyed on `currentPath` that skips the first value. This is an exception to the rule above about effects: closing calls the application's `onNavOpenChange`, and React warns when that happens during render. Test that a controlled shell logs no console error. The prop's comment says it does not mark the current item.
  - Close on a widening window: in an effect that runs only while the drawer is open, add a `change` listener to `matchMedia` for the breakpoint (40rem, 48rem or 64rem) and close the drawer when it starts to match. Do nothing where `matchMedia` is missing. Do not use the `useMediaQuery` hook of `Tabs`: it reads `false` on the server, so a page that loads with the drawer open on a wide window would close it by itself. Never close because the query already matches. A controlled `navOpen` gets one `onNavOpenChange(false)` per crossing.
  - Focus: when the drawer closes, the menu button is focused as today. When the window has widened that button is hidden and cannot take focus: then focus the rail, with `tabIndex={-1}` and no outline. Tell by whether the button has focus after `focus()`, not by measuring it, since jsdom has no layout.
  - Add `relative` to the rail's scrolling list, so a hidden label in it cannot widen the page.
  - Docs: rewrite "The drawer and a wider window" and the sentences that say no script watches the width, on the page and in the component's comment. The `scroll-padding-top` recipe has to use the same width as `collapseBelow`.
  - Check `shell-widens`, on `/demo/app-shell`: at 390px open the drawer, set the window to 1280px: the dialog is gone and focus is inside the page's navigation, not on `<body>`.
  - Changeset: the three props; "Behaviour change:" the drawer closes when the window grows past the breakpoint.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only shell-widens` → `ok shell-widens`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T11 — Navigation badges and icons

- **Depends on:** none
- **Covers:** FR-10, FR-12, FR-13, AC-10
- **Files:** `packages/ui/src/patterns/Sidebar/Sidebar.tsx` (modify), `packages/ui/src/patterns/Sidebar/Sidebar.test.tsx` (modify), `packages/ui/src/patterns/NavBar/NavBar.tsx` (modify), `packages/ui/src/patterns/NavBar/NavBar.test.tsx` (modify), `apps/docs-site/app/(docs)/patterns/sidebar/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/nav-bar/page.mdx` (modify), `.changeset/nav-item-badges-and-icons.md` (new)
- **Do:** `NavItem` treats `false` and `''` as no badge only in a collapsed rail. Use that rule everywhere: no pill, and no `badgeLabel` words. `0` keeps drawing "0", a recorded decision. Do the same in the three places `NavBar.tsx` tests `item.badge != null`. The icon slot becomes `min-w-[14px] shrink-0` in place of `w-[14px]`, in `NavItem` and in `NavBar`'s group button, so a 20px icon does not run into the label. Add `relative` to the scrolling list of the vertical `NavBar`. Docs: `badge={count > 0 && count}`, and to use one icon size in a list so that the labels line up. Changeset: "Behaviour change:" for the pill and for the icon slot.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T12 — Hidden labels stay inside scroll boxes

- **Depends on:** T1
- **Covers:** FR-12, FR-13, AC-12, AC-13
- **Files:** `packages/ui/src/patterns/Carousel/Carousel.tsx` (modify), `packages/ui/src/components/CodeBlock/CodeBlock.tsx` (modify), `packages/ui/src/patterns/FilterBar/MoreFilters.tsx` (modify), `packages/markdown/src/Markdown.tsx` (modify), `packages/boards/src/Board.tsx` (modify), `apps/docs-site/scripts/layout-checks/hidden-label.mjs` (new), `.changeset/scroll-boxes-hold-hidden-labels.md` (new)
- **Do:** An absolutely positioned hidden label inside a scroller that is not positioned is not clipped by it, and can widen the page. Add `relative` to the scrolling element of: the thumbnail strip of `Carousel` (not its viewport, whose parent is positioned already), the code area of `CodeBlock`, the panel of `MoreFilters`, the table wrapper of `Markdown`, and the `section` of `Board`. Leave `ReviewCard`, `ComparisonTable`, `ListingDetail` and `MermaidDiagram`: they hold no such label or contain it already.
  - Check `hidden-label` (390 by 844), on the Carousel page: in the thumbnails example make the strip's parent `position: relative`, append to the strip a child 1500px wide that does not shrink, with a bare 1px `position: absolute` element at that child's end, and require that the preview pane does not scroll sideways. The label has to sit at the end of a wide child: appended to the strip itself, a flex row, it lands at the strip's start and the check passes on the old code.
  - For `Board`, drag a card between columns with the pointer on its docs page in Chrome, before and after, and say in your report that the card and its overlay follow the pointer the same.
  - The changeset names `@ship-it-ui/ui`, `@ship-it-ui/markdown` and `@ship-it-ui/boards`, and says that in an application's own scroll box a hidden label should be a `VisuallyHidden`, in a box that is `relative`.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --filter=@ship-it-ui/markdown --filter=@ship-it-ui/boards` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/layout-check.mjs --only hidden-label` → `ok hidden-label`; `pnpm exec changeset status` → exit 0, nothing above `patch`
- **Kind:** code · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: A Chrome script for layouts, failing on today's card and section nav"]
  T2["T2: Horizontal tabs that scroll, with the active tab in view"]
  T3["T3: Space under a strip, and a section nav that fills its column"]
  T4["T4: A table that scrolls in its own box"]
  T5["T5: A sort select the table places itself"]
  T6["T6: Rows that open something without a link"]
  T7["T7: Table size, flush edges, sort sensitivity and a quiet sort mark"]
  T8["T8: Badges that truncate and records whose actions wrap"]
  T9["T9: A card's header wraps"]
  T10["T10: The shell's breakpoint, main class and drawer"]
  T11["T11: Navigation badges and icons"]
  T12["T12: Hidden labels stay inside scroll boxes"]
  T1 --> T2
  T2 --> T3
  T1 --> T4
  T4 --> T5
  T5 --> T6
  T6 --> T7
  T1 --> T8
  T1 --> T9
  T1 --> T10
  T1 --> T12
```

- Wave 1: T1, T11 (can run in parallel)
- Wave 2: T2, T4, T8, T9, T10, T12 (can run in parallel)
- Wave 3: T3, T5 (can run in parallel)
- Wave 4: T6
- Wave 5: T7
- Critical path: T1 → T4 → T5 → T6 → T7

## Open questions

- OQ-1 (non-blocking): should a single row be able to opt out of `onRowOpen`, as `rowHref` allows by returning `undefined`? — default if unanswered: no; every row opens, and a blank link cell leaves its row alone.

## Audit

A design challenge, then one cold read, as for the two large plans before it. The full multi-agent review was not run.

- **Design challenge** (an independent agent, 2026-12-29, measuring in Chrome) changed what `Tabs` watches (F-3), focus before a row opens (F-7), how `flush` is worked out (F-8), the basis of the record row and the card title (F-11, F-12), how the shell's drawer closes (F-13), the syntax of the spacing classes (F-16) and which scroll boxes change (T12).
- **Cold read** (another independent agent, 2026-12-29, in Chrome with the plan's classes on the real components): one blocker, six major and eight minor findings, all accepted.
  - Blocker: the `hidden-label` check passed on the old code. Rewritten in T12 and AC-12.
  - Major: checks measured the document, which a docs page never lets grow (Conventions, T2, T4); the table's outer box lacked `min-w-0`, and its margin widened the page by 3px (T4); `wrap-anywhere` broke ordinary words (T9); V-2 did not say that actions beside a short title can drop; closing on `currentPath` during render makes React warn (T10).
  - Minor: V-3, V-6, V-7, F-11 and FR-12 reworded; the checkbox cell under `flush` (T7); no new warning for `rowHref` tables (T6); a wrong sentence about `sr-only` removed (T4).
- **Not covered:** the look of the sort mark, the hand-over of focus to the rail, the board drag, right-to-left pages, Safari, Firefox and screen readers. The revised text was checked by its author and the linter only.

## Status

Approved by the maintainer on 2026-12-29, to be built now, with the new header on every `Card` (V-2) and not as an option.

- 2026-12-29, plan correction, decided by the maintainer: in T3 the column of a folding `SectionNav` drops the strip space by setting `--strip-space` to 0 there. The class the card named, `tabs-vertical:pb-0`, took away an application's own bottom padding on a wide window (16px before, 0 after, measured in Chrome).

- 2026-12-29, built on `consumer-requests-2026-12`, `21decad` to `c6124a4`. Nothing is pushed.
  - **Still to be shown, by a person:** Safari, Firefox, a real phone, a screen reader and right-to-left pages, for everything here.
  - **Tasks:** T1 `0740b43`, T2 `9fb0356`, T3 `adc9002`, T4 `2c37fad`, T5 `40893d7`, T6 `0243b83`, T7 `f62a868`, T8 `1abb72a`, T9 `15a47bc`, T10 `09828ec`, T11 `21decad`, T12 `a8810f3`. Each card's checks were run again, uncached, on the branch.
  - **Checks on `c6124a4`, uncached:** 53 of 53 tasks (build, test, typecheck, lint; ui 3,340 tests); `picker-check.mjs` 10, `overlay-check.mjs` 14 and `layout-check.mjs` 9 lines, all `ok`; `changeset status` exit 0, nothing above `patch`. `format:check` names only the maintainer's untracked private file. By these, SC-1 to SC-10 are met in Chrome and jsdom.
  - **Deviations:** with `overflow="scroll"` a sticky header sits at -3px, because it sticks inside the box's 3px padding (T4). As an item of a flex row a vertical `SectionNav` stays as wide as its longest link; the page and the changeset say so (T3). `onRowOpen` focuses the row's button in the button's own click handler (T6).
  - **An eighth visible change**, in T12's changeset and told to the maintainer after the approval: an application's own absolutely positioned element inside a `Carousel` strip, `CodeBlock`, `MoreFilters`, a Markdown table or a `Board` is now placed from that box.
  - **Reviews of the whole change,** by two independent agents. One tried it in Chrome and found that a strip of tabs in a `Tabs` of limited height was squashed until its tabs were gone, and that `currentPath` missed a path that follows `undefined`. The other broke the code on purpose and found four gaps in the tests and docs. All fixed: `d104d36`, `07bd566`, `dc93d3d`. A third agent read the fixes and found that `shrink-0`, used in `07bd566`, also kept the strip from narrowing in a row, which widened the page. `c6124a4` protects only the height, with the classes that agent had tested; its 828 Chrome cases then showed no page wider than before the fixes. No one has read `c6124a4` independently.
  - **Left alone:** closing the phone drawer can scroll a page that was scrolled down (1500px to 1090px; the code before this plan does the same). The built-in sort select always says "Sort by" and "Default order". A `meta` text wider than a whole wrapping `RecordRow` still overflows. A flush table keeps its header background, so its text touches the edge of the band. Opening a table row has no Chrome check; it was tried by hand with a click, Enter and Space.

- 2026-12-29, of the items left alone these are closed: the page no longer moves when the phone drawer closes, nor when anything else opened from a sticky header does (`263a00f`, corrected by `fd6c2c8`), and a long `meta` stays inside a wrapping `RecordRow` (`0657d6d`). A horizontal `NavBar` item with children draws its badge (`50ea199`). The Chrome check `shell-keeps-scroll` was added.

## Related

- [combobox-selection-select-lists-and-field-press](combobox-selection-select-lists-and-field-press.md), [overlays-that-return-focus-and-fit-the-window](overlays-that-return-focus-and-fit-the-window.md) — the plans before this one on the same branch
- [consumer-requests-december-2026-programme](../status/consumer-requests-december-2026-programme.md) — the nine plans and what is left
- [a-scroller-clips-what-overhangs-it](../scars/a-scroller-clips-what-overhangs-it.md), [an-unpositioned-sr-only-box-lengthens-the-page](../scars/an-unpositioned-sr-only-box-lengthens-the-page.md), [jsdom-has-no-matchmedia](../scars/jsdom-has-no-matchmedia.md) — traps in this area

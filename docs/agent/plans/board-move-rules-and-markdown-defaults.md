---
type: plan
status: completed
approval: approved
created: 2026-12-30
updated: 2026-12-30
summary: A `canMove` check and columns that take no reordering on `Board`; app-wide `Markdown` defaults, `size="lg"`, a Mermaid fence factory with options and an opt-in `fit`; a time-out prop and two hosting notes for the Mermaid sandbox; the weekly audit switched on again and covering what the frame bundles.
author: claude-opus-5-6
tags: [boards, markdown, mermaid, audit, ci]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@61df708
---

# Plan: Board move rules, Markdown defaults and an audited Mermaid frame

## Summary

A `Board` learns which moves an app refuses, and its menu, its "Move to…" dialog and its drag all follow the same answer. `Markdown` gets one place for app-wide settings, a larger size, a way to give Mermaid fences options, and diagrams that shrink to a narrow page. The sandbox's time limit becomes a prop, and the hosting notes cover two set-ups in which the frame never loads. The weekly audit, switched off since June 2026, runs again and checks the packages inside the frame, which `pnpm audit --prod` does not see. Nothing changes for an app that uses none of this. The biggest risk is the drag inside a column that takes no reordering. Done when the tests and Chrome checks in the cards pass and `audit-frame.mjs` reports a known bad version.

## Context

- **Problem:** `Board` can close a column to cards from elsewhere but cannot refuse one card, or keep a sorted column in its order. `Markdown` settings must be repeated at every use and cannot reach the preview of `MarkdownField`. `mermaidFence` takes no options. A site with a strict framing header, or with its static files behind a sign-in, gets a diagram that fails after 60 seconds. Nobody is told when a package bundled into the frame has an advisory.
- **Why now:** a branded consumer works around each of these in its own code until the release holds them.
- **Request:** the maintainer's recorded decisions on the consumer requests of December 2026: [what was declined or changed](../decisions/consumer-requests-of-december-2026-what-was-declined-or-chan.md).

## Success criteria

- SC-1: The menu and the "Move to…" dialog of a card never offer a move that `canMove` or the column refuses, and a drag never makes one. (stated)
- SC-2: A card dropped on a closed column still goes to the nearest open one. (stated)
- SC-3: Settings given once reach every `Markdown` under them and the preview of `MarkdownField`. (stated)
- SC-4: A `mermaid` fence can be given labels and options without a hand-written renderer. (stated)
- SC-5: `size="lg"` sets 15px text with headings that follow it; the other sizes do not change. (stated)
- SC-6: With `fit`, a diagram 380px wide is seen whole in a box 290px wide. (stated)
- SC-7: The sandbox's load limit can be set, and the README tells the two kinds of host above what to change, with the frame's sandbox as strict as today. (stated)
- SC-8: The weekly audit runs on its schedule and fails when a package bundled in the frame has a published advisory. (stated)

## Non-goals

- A rule for each position in a column. `canMove` answers for a column as a whole.
- Putting a card dropped on a closed column back where it started: the nearest open column is documented and tested behaviour.
- Reordering columns.
- Any change to the frame's `sandbox` attribute or its policy.
- A promised number of days for a security fix.
- Default words of `ui` components: `Markdown` keeps its own labels.
- Fixing the advisories `pnpm audit` reports in the workspace today (F-15).

## Constraints

- No export, prop or value is renamed or removed ([prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md)); every new prop is optional.
- Every changeset is a `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)).
- Diagrams draw in the sandboxed frame and fail closed ([mermaid-draws-in-a-sandboxed-frame-by-default](../decisions/mermaid-draws-in-a-sandboxed-frame-by-default.md)).
- The repository is public: tracked files say "a branded consumer" and carry no request numbers.

## Facts and assumptions

### Facts

- F-1: a closed column is refused in one place for moves and one for the menu, and a card's own column is never refused — evidence: `packages/boards/src/move.ts:74`, `packages/boards/src/move.ts:128`.
- F-2: the dialog always lists the card's own column first and starts on it — evidence: `packages/boards/src/Board.tsx:658`, `packages/boards/src/MoveDialog.tsx:53`.
- F-3: during a drag a lane is a drop target when its column is open or is where the card started — evidence: `packages/boards/src/Board.tsx:710`. Two tests hold the behaviour of closed columns — evidence: `packages/boards/src/Board.test.tsx:817`, `packages/boards/src/Board.test.tsx:830`.
- F-4: a card with no `handle` cannot be moved today: the drag listeners and the menu live on the handle — evidence: `packages/boards/src/Board.tsx:81`.
- F-5: `SortableList` builds the same column records as `Board` — evidence: `packages/boards/src/SortableList.tsx:165`, `packages/boards/src/SortableList.tsx:363`.
- F-6: the frame client takes a load limit already; `MermaidSandbox` does not pass one — evidence: `packages/markdown/src/mermaid/frame/client.ts:94`, `packages/markdown/src/mermaid/frame/MermaidSandbox.tsx:27`.
- F-7: ran: a page in Chrome 159 with an `allow-scripts` frame, once per header → the frame's script runs with `frame-ancestors 'self'` and with `X-Frame-Options: SAMEORIGIN`; it never runs with `'none'` or `DENY`. With a cookie check, `frame.html` is asked for with the `SameSite=Lax` cookie and `frame.js` without it, so the script is redirected and never runs.
- F-8: the defaults of `Markdown` are set in its parameters, and `MarkdownField` previews with a plain `Markdown` — evidence: `packages/markdown/src/Markdown.tsx:570`, `packages/markdown/src/MarkdownField.tsx:139`.
- F-9: headings keep one size whatever `size` is: 22, 18, 16, 14 and 13px — evidence: `packages/markdown/src/Markdown.tsx:203`, `packages/tokens/src/typography.ts:26`.
- F-10: `mermaidFence` passes only the text — evidence: `packages/markdown/src/mermaid/MermaidDiagram.tsx:381`.
- F-11: a drawing gets its natural size as attributes and an inline `max-width: none`; a test holds it — evidence: `packages/markdown/src/mermaid/render.ts:198`, `packages/markdown/src/mermaid/render.ts:202`, `packages/markdown/src/mermaid/MermaidDiagram.test.tsx:597`.
- F-12: ran: the rules of T6 on a 380 by 200 drawing in a shadow root in Chrome → box 800px wide: 380px; box 290: 264px, whole, no scroll; box 200: 237.5px, and the box scrolls; without `fit`: 380px in all.
- F-13: the audit's schedule is commented out, so it runs only by hand — evidence: `.github/workflows/audit.yml:11`. ran: `git log -S"# schedule:" -- .github/workflows/audit.yml` → commit `206fa53` of 2026-06-01, which gives no reason; ran: `gh run list --workflow=audit.yml` → four scheduled runs, all green, the last on 2026-06-01.
- F-14: with the schedule on, two faults would remain: `--prod` leaves out `mermaid`, a dev dependency of the package that bundles it, and `|| echo` keeps the run green whatever is found — evidence: `.github/workflows/audit.yml:31`.
- F-15: ran: `pnpm audit --prod --audit-level=high` in a copy → exit 1, 3 advisories, one high (`parse5`).
- F-16: the frame's build knows all its packages with their versions but records only Mermaid's — evidence: `packages/markdown/scripts/build-frame.mjs:201`, `packages/markdown/scripts/build-frame.mjs:211`. A test pins the record — evidence: `packages/markdown/scripts/build-frame.test.ts:87`.
- F-17: ran: a `POST` of `{"dompurify":["2.0.0"],"mermaid":["12.4.1"]}` to npm's bulk advisory address → 200, 27 advisories for `dompurify` with severity, range and link, none for `mermaid`.

### Assumptions

- A-1: a lane whose sorting strategy moves nothing, and whose cards stay drop targets, keeps a dragged card in its place without jumping. If wrong, the card may flicker while it is over its own column; the move is refused all the same. Settled by T2, in Chrome.
- A-2: Mermaid's labels are 16px, its own default, since the package sets no size, so a scale of 0.625 gives 10px, the smallest text of the type scale. If wrong, the lower limit changes. Settled by T6.
- A-3: a scheduled workflow runs only from the default branch, so the schedule cannot be seen working before the merge. If wrong, it starts sooner, which does no harm. Settled by a person after the merge.

## Approach

**Chosen:** for the board, one function gives the columns as they are for one card, with refused ones closed and its own marked when it may not be reordered. The menu, the dialog, the drag and the final move all read that. The deciding factor is SC-1: with one answer they cannot disagree. For Markdown, a context holds the defaults and `Markdown` reads it, so the field's preview needs no code. For the audit, the frame's own build record is checked, because it says what ships.

- **`canMove` for each position:** rejected. The dialog's position field could not show gaps, and nobody asked.
- **Turning the home lane off as a drop target:** rejected. The nearest card of the next column would become the target while the pointer is still at home.
- **`pnpm audit` without `--prod`:** rejected as the frame's check. It reports 13 advisories today, mostly in build tools, and says nothing about what is in the frame.
- **Scaling a diagram without a lower limit:** rejected. A wide diagram on a phone could not be read.

### Visible changes

- None by default. A new "load" limit, `fit`, the size and the move rules are all opt-in.

## Risks and rollback

- R-1: `canMove` is slow or changes its answer between two calls. It is called only for the card whose menu or dialog is open or that is dragged, and again when the move is made.
- R-2: the audit turns red for an advisory with no fix. That is its purpose; it blocks no pull request.
- R-3: provider defaults hide a setting: an app sets `images` to `true` for everyone and forgets a place with text from others. The docs say to set the strict value in the provider.
- **Rollback:** one commit per task. The schedule is two lines.

## Specification

### Requirements

- FR-1 (SC-1, SC-2): `Board` takes `canMove`, and `BoardColumn` takes `reorderable`; the menu, the dialog, the drag and the final move follow them.
- FR-2 (SC-7): `MermaidSandbox` takes `loadTimeoutMs`; the README and the docs page tell how to host the frame's folder under a strict framing header and behind a cookie check.
- FR-3 (SC-3): `MarkdownProvider` sets defaults for every `Markdown` under it.
- FR-4 (SC-5): `Markdown` takes `size="lg"`.
- FR-5 (SC-4): `createMermaidFence` returns a fence renderer with options.
- FR-6 (SC-6): `MermaidDiagram` takes `fit`.
- FR-7 (SC-8): the frame's `build.json` lists every bundled package and version, and a change in that list fails a test until it is recorded.
- FR-8 (SC-8): the weekly audit runs on its schedule, checks that list, and fails on an advisory; the README states the policy.

### Acceptance criteria

- AC-1 (FR-1): GIVEN `canMove` refuses "Done" for a card WHEN its menu and its dialog open THEN neither names "Done", and other cards still offer it.
- AC-2 (FR-1): GIVEN a column with `reorderable: false` WHEN the menu of its card opens THEN it has no "Move up", "Move down", "Move to top" or "Move to bottom", and the dialog does not list that column and starts on the first other one at position 1.
- AC-3 (FR-1): GIVEN the same column WHEN its card is dragged over another card of it and dropped, or dragged out and back THEN `onMove` is not called and the order is as before; WHEN a card from elsewhere is dropped in it THEN it lands where it was dropped.
- AC-4 (FR-1): GIVEN a closed or refused column WHEN a card is dropped on it THEN the nearest open column takes it, shown by the two tests of F-3, which stay unchanged.
- AC-5 (FR-2): GIVEN `loadTimeoutMs={5000}` WHEN the frame never answers THEN waiting diagrams fail with `'load'` after 5 seconds; without the prop, after 60.
- AC-6 (FR-2): GIVEN the frame's folder sent with `frame-ancestors 'none'`, or behind a cookie check, WHEN a diagram draws THEN it fails with `'load'`; with `'self'`, or the folder left out of the check, it is drawn.
- AC-7 (FR-3): GIVEN a provider with `images={false}` and one label WHEN a `Markdown` and a `MarkdownField` preview render THEN both follow it; a prop on `Markdown` wins; a label given on `Markdown` leaves the provider's other labels in place.
- AC-8 (FR-4): GIVEN `size="lg"` WHEN it renders THEN the text is `text-body-lg` and headings are one step larger; at `sm` and `md` the markup is unchanged.
- AC-9 (FR-5): GIVEN `createMermaidFence({ labels, fit: true })` WHEN a fence renders THEN the diagram has both.
- AC-10 (FR-6): GIVEN `fit` WHEN the box is narrower than the drawing THEN the drawing shrinks to it, down to 0.625 of its size, below which the box scrolls; it is never enlarged.
- AC-11 (FR-7): GIVEN a built frame WHEN `build.json` is read THEN every package named in `THIRD-PARTY-NOTICES.txt` is there with its version.
- AC-12 (FR-8): GIVEN a record with `dompurify` 2.0.0 WHEN `audit-frame.mjs` runs THEN it prints the advisories and exits 1; with today's frame it exits 0; when it cannot check, it exits 2.

### Non-functional targets

- `canMove` is not called while a board renders with no menu, dialog or drag open.

### Interfaces and data shapes

- `BoardColumn.reorderable?: boolean` — default `true`. `false`: the column's cards cannot change their order in it. They can leave, and cards from other columns enter where they are dropped unless `acceptsDrop` is `false`.
- `BoardProps.canMove?: (item: T, toColumn: string) => boolean` — asked for each column, the card's own included, where it means reordering. It can only refuse: a closed column stays closed whatever it answers.
- `MermaidSandboxProps.loadTimeoutMs?: number` — default 60000.
- `MarkdownProviderProps`: `headingLevel`, `size`, `images`, `transformUrl`, `fences`, `labels`, all optional with the types they have on `Markdown`, and `children`.
- `MarkdownProps.size?: 'sm' | 'md' | 'lg'`.
- `createMermaidFence(options?: MermaidFenceOptions): FenceRenderer`, with `MermaidFenceOptions = Omit<MermaidDiagramProps, 'chart'>`.
- `MermaidDiagramProps.fit?: boolean` — default `false`.
- `build.json`: `{ "build": string, "mermaid": string, "packages": { [name]: string[] } }`; `build` and `mermaid` as today.

### Edge cases

- **A card that may go nowhere:** the menu shows the four moves, all disabled, so it is never empty; "Move to…" is left out. The docs say to leave the `handle` out of such a card instead.
- **The answer changes while the menu or a drag is open:** the final move asks again, and a refused one is not made.
- **One package bundled in two versions** (`d3-array` is): both are listed and checked.
- **A `loadTimeoutMs` that is not a finite number above 0, or too large for a timer:** the default is used, or the largest a timer takes. `Infinity` would otherwise fire at once.
- **Providers inside providers:** the inner one wins setting by setting and label by label.
- **`fit` and forced drawing in the page (`loadMermaid`):** the same, since both paths write the drawing with `writeSvg`.

## Verification

- **Setup:** `pnpm install --frozen-lockfile`; Google Chrome installed; network for `audit-frame.mjs`.
- **Baseline at `7692eaa`** (`61df708` adds notes only): 53 of 53 build, test, typecheck and lint tasks pass, as recorded in [the touch plan](touch-sizes-for-every-control.md).
- **Final check:** `pnpm exec turbo run build test typecheck lint --force --concurrency=3` → passes; `node apps/docs-site/scripts/layout-check.mjs` and `node apps/docs-site/scripts/mermaid-frame-check.mjs` → pass; `node packages/markdown/scripts/audit-frame.mjs` → exit 0; `pnpm exec changeset status` → nothing above `patch`. SC-1 and SC-2 by AC-1 to AC-4; SC-3 by AC-7; SC-4 by AC-9; SC-5 by AC-8; SC-6 by AC-10; SC-7 by AC-5 and AC-6; SC-8 by AC-11 and AC-12.
- **By a person:** after the merge, start "Weekly audit" by hand once, and look for the scheduled run the Monday after. Before the release, drag a card in Safari.

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root, with `--concurrency=3` for turbo. Run a command with an unquoted glob or a loop under `bash -c '…'`.
- Tests need built dependencies: `pnpm exec turbo run test --filter=<package>` builds them first. For one file: `pnpm exec turbo run build --filter=@ship-it-ui/boards^... && pnpm --filter @ship-it-ui/boards exec vitest run <path inside the package>`, or the same with `markdown`. Do not run a docs build and tests at once.
- Tests use vitest with explicit imports, React Testing Library, `userEvent`, and `vitest-axe` where the file already does. Write the new tests first, run them on the unchanged code and say in your report which failed. jsdom has no layout: assert class tokens and attributes, and use the helpers a test file already has (`stubRects`, `startDrag` and `drop` in `packages/boards/src/Board.test.tsx`).
- eslint-plugin-react-hooks v7 is strict: do not read or write a ref during render, and do not set state in an effect to follow a prop.
- Every file with a hook, a context or a handler starts with `'use client'`. `className` is merged with `cn`; use semantic token classes and logical properties, and write a class that reads a CSS variable with brackets.
- Every new prop is optional and has a JSDoc comment, from which the docs props tables are built. An app that passes none of the new props gets today's markup and classes.
- An example is `apps/docs-site/examples/<component>/<name>.tsx` with `'use client'` and a default export, shown with `<LivePreview example="<component>/<name>" />`. After a docs build, `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0.
- A Chrome check of a layout is a module `apps/docs-site/scripts/layout-checks/<name>.mjs` that exports `name` and an async `run(page, helpers)`, like its neighbours. Run it on a fresh docs build. Show it failing first, and put the `FAIL` line in your report. Never loosen a check to make it pass.
- A changeset is a new file `.changeset/<name>.md`: `---`, one line `'<package>': patch` per package, `---`, a blank line, then plain sentences for someone using the component.
- The repository is public: name no consumer or outside product, and no request number. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- No new dependency. Format what you touch with `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it. Do not edit `docs/agent/`, `.private/` or files outside your card. Stage by path; never `git add -A`; never `git stash`.

### T1 — The move rules, in the menu and the dialog

- **Depends on:** none
- **Covers:** FR-1, AC-1, AC-2
- **Files:** `packages/boards/src/move.ts` (modify), `packages/boards/src/move.test.ts` (modify), `packages/boards/src/Board.tsx` (modify), `packages/boards/src/Board.test.tsx` (modify), `packages/boards/src/MoveHandle.tsx` (modify), `packages/boards/src/MoveDialog.tsx` (modify)
- **Do:**
  - In `move.ts`, `ColumnIds` gets an optional `reorderable`; left out it means `true`, so the records `SortableList` and the tests build stay valid. Add `columnsFor(columns, id, allows?)`, where `allows` is `(column: string) => boolean`. It returns the columns as they are for that card: another column's `acceptsDrop` is also `false` when `allows` refuses it, and the card's own column's `reorderable` is also `false`.
  - `moveCard` returns `null` for a move within the card's own column when that is not `reorderable`. `menuMoves` then gives no up, down, top or bottom, and returns a new `reorder: boolean`.
  - `Board` takes `canMove`, and `BoardColumn` takes `reorderable`. `BoardProps.canMove?: (item: T, toColumn: string) => boolean` is asked for each column, the card's own included, where it means reordering; it can only refuse, so a closed column stays closed whatever it answers. `BoardColumn.reorderable?: boolean`, default `true`: `false` means that the column's cards cannot change their order in it, though they can leave it, and cards from other columns enter where they are dropped unless `acceptsDrop` is `false`. Work out `columnsFor` only for the card whose menu or dialog is open, and in `moveTo` and `handleDragEnd` just before the move is made. Do not call `canMove` for the other cards.
  - `MoveHandle`: leave the four moves out when `reorder` is `false`, unless the menu would then be empty, in which case show them disabled as at the end of a list. `Board` passes no `onMoveTo` when no column is left to choose. The separator above the first group shown goes too.
  - `MoveDialog`: `Board` lists the card's own column only when it can be reordered. When the list does not hold `current.column`, start on its first column at position 1. When the answer changes while the dialog is open and the chosen column leaves the list, fall back in the same way, worked out during render; with no column left, `Board` renders no dialog. A `SortableList` passes no columns and works as before.
  - Tests: AC-1 and AC-2, the menu of a card that may go nowhere, a `canMove` that says yes to a closed column, a move refused between the menu opening and the click, and that `canMove` is not called by a render with nothing open.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/boards --concurrency=3` → passes, with the new tests of `move.test.ts` and `Board.test.tsx` shown failing first
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T2 — The move rules while dragging

- **Depends on:** T1
- **Covers:** FR-1, AC-3, AC-4
- **Files:** `packages/boards/src/Board.tsx` (modify), `packages/boards/src/Board.test.tsx` (modify), `apps/docs-site/examples/board/move-rules.tsx` (new), `apps/docs-site/app/(docs)/patterns/board/page.mdx` (modify), `apps/docs-site/scripts/layout-checks/board-fixed-order.mjs` (new), `.changeset/boards-refuse-moves.md` (new)
- **Do:**
  - When a drag starts, keep in state the dragged card's columns from `columnsFor`, beside `homeColumn`. A lane is open while that card is dragged when its column takes it or is its home. The home lane stays a drop target even when it cannot be reordered, and so do its cards: turning them off would make a card of the next column the nearest one.
  - A home lane that cannot be reordered uses a sorting strategy that returns `null` for every card, so nothing shuffles. When the card comes back to it in the same drag, `moveOver` puts it at the index it started from, not beside the card it is over.
  - Keep the tests "never makes a closed column the target of a drag from another column" and "lets a card dragged out of a closed column come back to it in the same drag" as they are.
  - New tests: AC-3 in its three parts, and a column refused by `canMove` that behaves in a drag as a closed one does.
  - The example has three columns: "To do", "In review", which only cards marked as tested may join (`canMove`), and "Done", sorted by date with `reorderable: false`. The docs page gets a section "Refusing a move" after "Closed columns", with the rule for a card's own column, the note that a card which may never move is better given no `handle`, and a `reorderable` row in the table of column fields. Keep the section on closed columns true.
  - The check `board-fixed-order` drags the first card of "Done" over the second with a mouse and, while it is held there, requires that the other cards have not moved; after the drop the order is the same.
  - Changeset for `@ship-it-ui/boards`: the two additions, and that a board without them works as before.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/boards --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3 && node apps/docs-site/scripts/layout-check.mjs --only board-fixed-order` → `ok board-fixed-order`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T3 — The sandbox's load limit and the hosting notes

- **Depends on:** none
- **Covers:** FR-2, AC-5, AC-6
- **Files:** `packages/markdown/src/mermaid/frame/MermaidSandbox.tsx` (modify), `packages/markdown/src/mermaid/frame/MermaidSandbox.test.tsx` (modify), `packages/markdown/scripts/frame.browser.test.ts` (modify), `packages/markdown/scripts/frame-test-page.ts` (modify), `packages/markdown/README.md` (modify), `apps/docs-site/app/(docs)/patterns/mermaid-diagram/page.mdx` (modify), `.changeset/mermaid-sandbox-load-limit.md` (new)
- **Do:**
  - `MermaidSandbox` takes `loadTimeoutMs` and passes it to `createFrameClient`, which takes it already. It joins `src` in the `useMemo`, so a change makes a new frame; the JSDoc says so. A value that is not finite or not above 0 gives the default; one above 2147483647 gives that number.
  - Browser tests: let `serve` send extra headers and refuse a request for the frame's folder without a cookie, and let the test page's draw take a short load limit. Show the four outcomes of AC-6. In the cookie case also assert that `frame.js` was asked for without the cookie.
  - README, "What the host page must allow", and the docs page's "The host page", get the same two notes. First: a site that sends `frame-ancestors 'none'` or `X-Frame-Options: DENY` with every file must send `frame-ancestors 'self'` or `SAMEORIGIN` with the frame's folder. Second: a site whose static files need a session must leave the frame's folder out of that check. The sandboxed frame has no origin of its own, so its request for `frame.js` carries no `SameSite` cookie; the folder's files are the same for everyone and hold nothing private. Say that the answer is never to add `allow-same-origin` to the frame.
  - Everywhere the two pages say 60 seconds, name the prop, and add both causes to the list under `'load'`.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/markdown --concurrency=3` → passes with Chrome installed and none of the browser tests skipped; `bash -c "grep -c 'loadTimeoutMs' packages/markdown/README.md"` → at least 1
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T4 — One place for Markdown defaults

- **Depends on:** none
- **Covers:** FR-3, AC-7
- **Files:** `packages/markdown/src/MarkdownProvider.tsx` (new), `packages/markdown/src/MarkdownProvider.test.tsx` (new), `packages/markdown/src/Markdown.tsx` (modify), `packages/markdown/src/MarkdownField.tsx` (modify), `packages/markdown/src/index.ts` (modify), `apps/docs-site/app/(docs)/patterns/markdown/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/markdown-field/page.mdx` (modify), `.changeset/markdown-defaults-in-one-place.md` (new)
- **Do:**
  - `MarkdownProvider` holds its settings in a context, with an empty object as the default. `MarkdownProviderProps` is `Partial<Pick<MarkdownProps, 'headingLevel' | 'size' | 'images' | 'transformUrl' | 'fences' | 'labels'>> & { children?: ReactNode }`: take the types from `MarkdownProps`, so that a value added there later is accepted here. An inner `fences` replaces the outer one whole. An outer provider's settings show through for each one the inner leaves out, and labels are merged one by one. Memoise the value on the settings, not on `children`.
  - `Markdown` reads the context: its own prop first, then the provider, then today's default. A label left out of its `labels` comes from the provider. `MarkdownField` needs no code, because its preview is a `Markdown`; correct the JSDoc of `renderPreview`, which says the preview loads images.
  - Export the provider and `MarkdownProviderProps` from the package's main entry.
  - Tests: AC-7, nested providers, and a preview in `MarkdownField` under `images={false}`.
  - Docs: a section "Defaults for the whole app" on the `Markdown` page, with a props table. Show the provider in a `'use client'` file of the app, as the page does for `NoPrefetchLink`, because functions (`fences`, `transformUrl`, `images`) cannot be passed from a server component. Say that for text written by others the strict `images={false}` belongs in the provider. The field's page says its preview follows the provider, and keeps `renderPreview` for one field.
  - Changeset for `@ship-it-ui/markdown`.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/markdown --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3` → passes; `bash -c "grep -c MarkdownProvider packages/markdown/dist/index.d.ts"` → at least 1
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T5 — A larger size of Markdown

- **Depends on:** T4
- **Covers:** FR-4, AC-8
- **Files:** `packages/markdown/src/Markdown.tsx` (modify), `packages/markdown/src/Markdown.test.tsx` (modify), `apps/docs-site/examples/markdown/large.tsx` (new), `apps/docs-site/app/(docs)/patterns/markdown/page.mdx` (modify), `.changeset/markdown-large-size.md` (new)
- **Do:**
  - `size` also takes `'lg'`: `text-body-lg` with the same `leading-[1.6]`. The size joins the internal context. At `lg` headings by depth are `text-h2`, `text-h3`, `text-h4`, `text-title`, then `text-body-lg font-semibold` twice; the footnotes' heading is `text-title` and their text `text-body`. Inline code and code blocks stay as they are. Write each class out in full.
  - The JSDoc of `size` says what `lg` is for: a page that is mostly text.
  - Tests: every depth at `lg`, `size="lg"` from a `MarkdownProvider`, and that the classes at `sm` and `md` are what they were.
  - The example is a short document with three levels of heading. Changeset for `@ship-it-ui/markdown`.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/markdown --concurrency=3` → passes, with the new tests shown failing first; `pnpm exec turbo run build --filter=docs-site --concurrency=3` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T6 — Mermaid fences with options, and diagrams that fit

- **Depends on:** T3
- **Covers:** FR-5, FR-6, AC-9, AC-10
- **Files:** `packages/markdown/src/mermaid/MermaidDiagram.tsx` (modify), `packages/markdown/src/mermaid/MermaidDiagram.test.tsx` (modify), `packages/markdown/src/mermaid/render.ts` (modify), `packages/markdown/src/mermaid.ts` (modify), `packages/markdown/README.md` (modify), `apps/docs-site/examples/mermaid-diagram/fit.tsx` (new), `apps/docs-site/app/(docs)/patterns/mermaid-diagram/page.mdx` (modify), `apps/docs-site/scripts/layout-checks/mermaid-fit.mjs` (new), `.changeset/mermaid-fences-with-options-and-fit.md` (new)
- **Do:**
  - `createMermaidFence(options)` returns a renderer that passes `options` to `MermaidDiagram` and keys it by the text, as `mermaidFence` does. `mermaidFence` becomes `createMermaidFence()`. Export the function and `MermaidFenceOptions`. The JSDoc says to call it once, outside any component, so that the `fences` object stays the same and `Markdown`'s memo holds.
  - `fit` sets a `data-fit` attribute on the host element that holds the shadow root, so switching it needs no new drawing. When the drawing has a usable `viewBox`, `writeSvg` also sets on the `svg` the attribute `data-sized` and the custom property `--ship-mermaid-width`, the natural width in px. `SHADOW_STYLE` gets, for `:host([data-fit]) > svg[data-sized]`: `width: 100%; height: auto; min-width: calc(var(--ship-mermaid-width) * 0.625); max-width: var(--ship-mermaid-width) !important`. The `!important` is needed against the inline `max-width: none`, which stays. A drawing without a `viewBox` has no `data-sized` and keeps its natural size, because `width: 100%` would enlarge it: test that.
  - Before you fix 0.625, read the computed `font-size` of a label in a drawn flowchart. The limit is 10px divided by that size, and a comment says so.
  - The test "keeps the size of a wide diagram, so it scrolls" stays as it is. New tests: AC-9, `data-fit` with and without the prop, and that switching `fit` does not draw again.
  - The example shows one left-to-right chart twice, with and without `fit`, each in a box with a `data-testid`. The check `mermaid-fit` waits for both drawings, reads the natural width from the `width` attribute, and sets each box so that the room inside is 1.2, 0.8 and 0.4 of it. With `fit` it requires the natural width, then the room with no sideways scroll, then 0.625 of the natural width with scroll; without `fit`, the natural width each time.
  - README "Drawing a diagram" and the docs page name both. Say that the options apply to every fence, so `loadMermaid` and `allowImages` belong there only when all the text is trusted. The docs page says that a small diagram is never enlarged and that a very wide one still scrolls.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/markdown --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3 && node apps/docs-site/scripts/layout-check.mjs --only mermaid-fit` → `ok mermaid-fit`; `node apps/docs-site/scripts/mermaid-frame-check.mjs` → exit 0
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T7 — A record of what the frame bundles, and a script that checks it

- **Depends on:** none
- **Covers:** FR-7, FR-8, AC-11, AC-12
- **Files:** `packages/markdown/scripts/build-frame.mjs` (modify), `packages/markdown/scripts/build-frame.test.ts` (modify), `packages/markdown/scripts/frame-packages.txt` (new), `packages/markdown/scripts/audit-frame.mjs` (new), `packages/markdown/scripts/audit-frame.test.ts` (new), `.changeset/mermaid-frame-lists-its-packages.md` (new)
- **Do:**
  - `buildFrame` writes `packages` into `build.json`: each bundled package's name with the list of its versions, both sorted. Update the test that pins the record, and add one that compares the record with the headings of `THIRD-PARTY-NOTICES.txt`.
  - `frame-packages.txt` is the same list, one `name@version` a line, committed and compared by a test with vitest's `toMatchFileSnapshot`. A comment in the test says what to do when it fails: update the file with `pnpm --filter @ship-it-ui/markdown exec vitest run scripts/build-frame.test.ts -u`, and name in a changeset the packages whose version changed. Under CI vitest does not write snapshots, so the test fails there.
  - `audit-frame.mjs [--build <build.json>]` reads the record, by default the one in `packages/markdown/mermaid-frame`, and sends its packages to `https://registry.npmjs.org/-/npm/v1/security/advisories/bulk` as `{ "<name>": ["<version>"] }` with Node's `fetch`. It prints one line per advisory (package, bundled versions, severity, affected range, title, link) and exits 1; prints how many packages it checked and exits 0 when there is none; and exits 2, saying why, when there is no record, the record has no packages, or the answer is not a 200 with an object. It must never print "none" when it could not check. Node built-ins only.
  - Tests give it a fake `fetch` for each exit and never use the network.
  - Changeset for `@ship-it-ui/markdown`: the shipped `mermaid-frame/build.json` lists every bundled package and version.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/markdown --concurrency=3` → passes; `pnpm exec turbo run build --filter=@ship-it-ui/markdown --concurrency=3 && node packages/markdown/scripts/audit-frame.mjs` → exit 0 and the number of packages; the same script with `--build` and a file in the temporary folder that lists `dompurify` 2.0.0 → exit 1 with links
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T8 — The weekly audit, on again

- **Depends on:** T6, T7
- **Covers:** FR-8
- **Files:** `.github/workflows/audit.yml` (modify), `packages/markdown/README.md` (modify)
- **Do:**
  - Put the two `schedule` lines back. After the set-up step, add a step that runs `node packages/markdown/scripts/build-frame.mjs` and then `node packages/markdown/scripts/audit-frame.mjs`. It has no `|| echo`: a finding fails the run, and GitHub then tells the person who last changed the schedule. Give it `if: ${{ !cancelled() }}`, so another step cannot hide it. The two steps that are there stay warnings, as today.
  - Correct the comment at the top: which step fails the run and why, that it blocks no pull request, and that it can be started by hand.
  - README: a section "Security updates of the bundled packages": the frame carries its own copies, so updating `mermaid` or `dompurify` in an app does not change them; `mermaid-frame/build.json` lists them; a weekly check compares them with npm's advisories; a fix ships in the next release after an advisory that has one, and the release's changelog names the versions. Promise no number of days. Under "Upgrading Mermaid", add the step that updates `frame-packages.txt` and its changeset.
- **Verify:** `bash -c "grep -nE '^  schedule:|cron:|audit-frame' .github/workflows/audit.yml"` → three lines, none commented out; `pnpm exec prettier --check .github/workflows/audit.yml packages/markdown/README.md` → passes; `node packages/markdown/scripts/build-frame.mjs && node packages/markdown/scripts/audit-frame.mjs` → exit 0
- **Kind:** config · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: The move rules, in the menu and the dialog"]
  T2["T2: The move rules while dragging"]
  T3["T3: The sandbox's load limit and the hosting notes"]
  T4["T4: One place for Markdown defaults"]
  T5["T5: A larger size of Markdown"]
  T6["T6: Mermaid fences with options, and diagrams that fit"]
  T7["T7: A record of what the frame bundles, and a script that checks it"]
  T8["T8: The weekly audit, on again"]
  T1 --> T2
  T4 --> T5
  T3 --> T6
  T6 --> T8
  T7 --> T8
```

- Wave 1: T1, T3, T4, T7 (can run in parallel)
- Wave 2: T2, T5, T6 (can run in parallel)
- Wave 3: T8
- Critical path: T3 → T6 → T8

## Open questions

None open. The maintainer settled these on 2026-12-30:

- An advisory on a bundled package fails the weekly run, that step only.
- The schedule goes back on. The maintainer was asked why it was switched off in June, named no reason, and approved switching it on.

## Audit

**The code, 2026-12-30.** An independent reviewer read the eight tasks and tried them. One fault blocked: Mermaid and its parser are published with nine packages already merged into their own files (`js-yaml`, `fastdom`, `langium`, `chevrotain-allstar` and five of the `vscode-*` ones), so the list of T7, the audit and the notices missed them. `49d71409` reads them from the comments in Mermaid's files, keeps their licences in `scripts/inlined-licences/`, and fails the build for one that has none there. With them on the list the audit finds no advisory. The same commit lets every step of the weekly audit run when an earlier one fails, and says that a Gantt chart's labels are smaller than 10px under `fit`. `a21a6454` announces a move that `canMove` refuses only as it is made.

A second reviewer read those fixes and found the list still short: packages can be merged in with no comment that names them. Eleven more were found, by looking for dependencies that a bundled package declares and never imports, and by reading the files that are one merged bundle: `heap`, `lodash`, `fmin`, `path-browserify`, `delaunator`, `robust-predicates`, a second `internmap` and the four dependencies of `roughjs`. `0e4b54ba` records them by the version of the package that holds them, and the build fails when that version changes or a declared dependency is never imported and not explained. Versions come from the lock files of those releases or from comparing the code; that of `robust-predicates` is inferred. One gap is left and written in the script: a package new to the frame that merged a development dependency. The same reviewer found that `a21a6454` dropped an earlier move still being saved, and spoke about a move nobody refused; `dc711e99` corrects both. No independent reader has seen these last two commits.

One smaller finding stays: on `ListingCard` and `ListingDetail`, `classNames.flag` with other corners does not reach the opaque layer under the flag, so the photo shows faintly through the corners outside that layer. The words of the flag stay on the opaque part. Every way tried of putting both layers on one element broke a flag given its own background.

**The plan.**

An independent reader read this on 2026-12-30 and built a small version of T2 and of `fit` in Chrome: A-1 holds, and a drawing without a `viewBox` was enlarged by the first rule, which T6 now avoids. The types that T1 and T4 needed from Interfaces are in the cards; the smaller points are in T1, T5 and T6. The linter's three warnings were read and do not apply. Not covered: the two hosting cases, dragging by touch or in Safari, the size of a label (A-2).

## Status

Approved by the maintainer on 2026-12-30, together with the four other plans that were left, to be built on `consumer-requests-2026-12` and pushed there as each part passes. No pull request and no release. An independent reader checks the plan before its build starts.

**Built on 2026-12-30**, all eight tasks.

Still to be shown, by a person: the audit workflow on GitHub, whose schedule runs only once it is on `main`; dragging by touch and in Safari; a screen reader; the two hosting set-ups on a real host.

| Task                                          | Commits                                        |
| --------------------------------------------- | ---------------------------------------------- |
| T1 The move rules, in the menu and the dialog | `cf93e61`, `bca1c1c`                           |
| T2 The move rules while dragging              | `60f3907`, `7d731d2`                           |
| T3 The sandbox's load limit                   | `903287c`, `91dd396`                           |
| T4 One place for Markdown defaults            | `2dfe24b`                                      |
| T5 A larger size of Markdown                  | `6ac5ef3`                                      |
| T6 Mermaid fences and diagrams that fit       | `59f6a0e`, `c854501`                           |
| T7 What the frame bundles, and its check      | `5a5d274`                                      |
| T8 The weekly audit                           | `5eacbee`                                      |
| Fixes after the reviews                       | `49d71409`, `a21a6454`, `0e4b54ba`, `dc711e99` |

Checks at `0e4b54ba`: build, tests, types and lint of `boards` (325 tests) and `markdown` (914) pass, and `audit-frame.mjs` reports no advisory for the 78 names it checks (84 packages with their versions); a planted old `dompurify` made it fail. At `9f9c2fd9`: `layout-check.mjs`, `overlay-check.mjs` and `mermaid-frame-check.mjs` pass.

## Related

- [mermaid-draws-in-a-sandboxed-frame-by-default](../decisions/mermaid-draws-in-a-sandboxed-frame-by-default.md) and [sandboxed-mermaid-renderer](sandboxed-mermaid-renderer.md) — the frame
- [boards-and-markdown-packages](boards-and-markdown-packages.md) — how both packages were built
- [consumer-requests-december-2026-programme](../status/consumer-requests-december-2026-programme.md) — the nine plans and what is left

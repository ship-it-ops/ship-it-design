---
type: plan
status: completed
approval: approved
created: 2026-12-14
updated: 2026-12-15
summary: 'Two optional packages: `@ship-it-ui/boards` (SortableList and Board, moved by pointer drag or by a move menu and dialog) and `@ship-it-ui/markdown` (Markdown, MarkdownField, a hardened Mermaid subpath); plus CodeBlock, CopyButton and StatusRegion in ui'
author: claude-fable-5-2
tags: [packages, drag-and-drop, markdown, mermaid, a11y, security, docs]
importance: core
plan_format: 2
base: next-release@a4f4cb8
---

# Plan: optional packages for boards and for Markdown

## Summary

A branded consumer that is being rebuilt on `@ship-it-ui/*` has four kinds of widget with no counterpart in the design system: a list reordered by dragging, a board of columns whose cards are moved by dragging, a Markdown renderer with a write and preview field and Mermaid diagrams, and a code block with a copy button. The first three need third-party libraries that `@ship-it-ui/ui` must not carry. This plan adds:

- to `@ship-it-ui/ui`, with no new dependency: `CopyButton`, `CodeBlock`, an exported `StatusRegion`, a `useFieldLabelId` hook and two small `TextLink` fixes;
- to `@ship-it-ui/icons`: a `grip` glyph;
- a new optional package `@ship-it-ui/boards`: `SortableList` and `Board`. An item is moved by dragging its handle with a pointer or a finger, or without dragging, from a menu the same handle opens ("Move up", "Move to top", a column, or "Move to…" for an exact place). Each move is reported once, and announced when the data shows it;
- a new optional package `@ship-it-ui/markdown`: `Markdown` (GitHub-flavoured Markdown drawn with the system's tokens; raw HTML is shown as text and unsafe addresses are dropped, and images load unless the caller turns them off, which the docs recommend for text from tools) and `MarkdownField` (write and preview); and under `@ship-it-ui/markdown/mermaid`, `MermaidDiagram`, which draws a diagram in the colours of the theme scope it sits in, with Mermaid installed only by consumers who use it.

`CodeBlock` and `CopyButton` live in `@ship-it-ui/ui` rather than the Markdown package, as the maintainer confirmed (OQ-9), because they need no library and are useful without Markdown; `StatusRegion` and `useFieldLabelId` belong in `ui` too, because both new packages use them. Each new package ships a one-line `tailwind.css` a consumer imports so its classes are compiled. The work is ordered in three phases so that the Mermaid part, the newest and most security-sensitive, comes last and can be cut without touching the rest.

## Context

The hand-off for this work ([branded-consumer-support-handoff](../status/branded-consumer-support-handoff.md)) lists "optional packages for a board with sortable lists, and for Markdown" as item 7. The maintainer's decision on them was: "Can we add components to be able to ingest a similar functionality? Doesn't need to match 1:1". The seven plans before this one are built and pushed on `next-release`; the last was [app-shell-and-section-navigation](app-shell-and-section-navigation.md).

The design system is split into packages so that a consumer pays only for what it uses ([monorepo-package-split](../decisions/monorepo-package-split.md), [separate-renderer-packages](../decisions/separate-renderer-packages.md)). A drag-and-drop library, a Markdown parser and Mermaid (about 1.6 MB compressed in full) belong in optional packages on that rule.

The consumer's own versions of these widgets were read as prior art. Two things in them shaped this plan. Their dragging is tested only by keyboard on stubbed rectangles, their one end-to-end test has to press keys again around a timing race in the drag library, and their pointer dragging is tested nowhere. And their Markdown text is written by people and by AI tools and then shown to other people, so what it may load or run matters.

## Success criteria

- SC-1: A list can be reordered by dragging an item's handle with a pointer or a finger, and without dragging, from a menu opened by a click, Enter or Space on the same handle. Each change calls one callback with the new order and the move. A screen reader hears the item's name and new position once the data shows the move, and hears that it was not moved or was put back when the caller refuses it, when the data says so, or when no answer comes within 10 seconds. A second move made before the caller answered the first is computed against what is on screen, and both are announced.
- SC-2: A board moves cards within a column, to another column and into an empty column, never into a closed column, by the same two means, with an exact place reachable through "Move to…". It is controlled by its caller, keeps a drag going when the same data is drawn again, and shows a move the caller puts back.
- SC-3: Markdown text renders with the system's tokens and runs nothing from text the application did not write: no raw HTML, and no unsafe link or image address. Images load by default, lazily and with no referrer; a caller turns them off with `images={false}`, or allows only some addresses with a function, and the docs recommend one of the two for text written by tools or by other people. Links go through `LinkProvider`; given a link adapter that does not fetch a link's target when it comes into view (the docs show one for Next.js), an internal link in the text makes no request until it is followed. The caller chooses the heading level it starts at. Wide tables and code scroll in named, focusable scroll areas a keyboard can reach; they are groups, not landmarks, so a document may hold any number of them.
- SC-4: A write and preview field edits Markdown, binds to a `Field` like any control, and keeps its text, its form value and its label while Preview is shown.
- SC-5: `@ship-it-ui/ui` has a `CodeBlock` and a `CopyButton` and gains no third-party dependency. Markdown's code fences render `CodeBlock`.
- SC-6: A Mermaid fence renders a diagram in the colours of the theme scope it sits in and is drawn again when that scope's theme changes. Diagram text cannot run script, cannot change the security or theme settings, and causes no request to another host in the attack list of AC-23. A diagram that fails says which of three things failed and shows its source. Mermaid is neither installed nor bundled for a consumer who does not import the subpath.
- SC-7: The two packages build, test, lint and are documented like the existing optional packages; a consumer gets their classes with one documented `@import`; the docs site and the branded test app use that same line.
- SC-8: Nothing that exists changes except as the "Visible changes" table says: the baseline checks (F-21) still pass, and no existing test is edited except where a card says so.

### Visible changes

| #   | Change to something that already exists                                                                                                                                                                                                               | Why                                                                                                                                                                                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| V-1 | `TextLink` shows a focus outline in forced colours, and the gap before its external-link mark follows the text direction.                                                                                                                             | Markdown multiplies the number of links; both gaps were found on the way                                                                                                                                       |
| V-2 | The docs' installation page gains an "Optional packages" section and no longer says that nothing needs configuring.                                                                                                                                   | The new packages need one `@import` each                                                                                                                                                                       |
| V-3 | `@ship-it-ui/icons` has one more glyph, `grip`.                                                                                                                                                                                                       | The move handle                                                                                                                                                                                                |
| V-4 | `DataState` takes its status region from the new `StatusRegion` module. Nothing it renders changes.                                                                                                                                                   | One implementation of the 100ms rule                                                                                                                                                                           |
| V-5 | The docs site's prose rules (`p`, `code`, `pre`, tables, `blockquote`, `hr`, `img`) no longer reach into live examples, so a few existing examples lose the docs' paragraph margin or inline-code styling. Docs site only; nothing published changes. | Inside a live example those rules beat the new components' own classes (a `CodeBlock`'s `pre` would scroll, a table header would be forced to the left); examples now look as they do in a consumer's app (T1) |

## Non-goals

- Reordering columns, dragging between two separate lists, horizontal or grid sorting, and virtualised lists.
- A keyboard "pick up and move with the arrows" dragging mode. The menu and the dialog are the keyboard path (see Approach).
- A Markdown toolbar, a WYSIWYG editor, syntax highlighting, raw HTML in Markdown, heading ids and in-page anchors, and a table of contents.
- `Markdown` as a React Server Component. It is a client component in this release.
- Drawing Mermaid diagrams only when they scroll into view.
- A browser test harness (such as Playwright) committed to the repository. Browser checks are run by hand by the executing session and by reviewers (see Verification).
- Fixing the existing optional packages (`map`, `graph-editor`, `cytoscape`), whose own Tailwind classes are not compiled for a consumer today. This is recorded as OQ-3.
- Adopting the packages in the consumer.
- Opening a pull request. The maintainer does that when the branch is ready.

## Constraints

- This repository is public. No consumer, product or company outside it is named in any tracked file, commit message or changeset. Tracked text says "a branded consumer".
- Everything is built on `next-release`; nothing is pushed without the maintainer's go-ahead for this plan; no pull request is opened.
- Every changeset is `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)).
- Commit messages carry no agent signature ([no-signature-in-commits](../instructions/no-signature-in-commits.md)).
- Node 24 and pnpm 9.12.0, with the hoisted linker (`.npmrc`).
- A package imports only what its own `package.json` declares, and a workspace package it needs built is also a devDependency ([ci-strict-resolution-masks](../scars/ci-strict-resolution-masks.md), [turbo-build-order-ignores-peer-dependencies](../scars/turbo-build-order-ignores-peer-dependencies.md)).
- Every link a component renders goes through `Anchor` ([link-provider-over-aschild](../decisions/link-provider-over-aschild.md)); a dark or light region is a `data-theme` scope ([nested-theme-scopes-over-inverse-tokens](../decisions/nested-theme-scopes-over-inverse-tokens.md)).
- Default labels are plain sentence case. The voice guide has no line for copying, moving or previewing; where it has one (a loading label) the component uses it ([new-components-default-labels-follow-the-voice-guide](../decisions/new-components-default-labels-follow-the-voice-guide.md)).
- `git stash` is never run ([git-stash-is-shared-by-every-worktree](../scars/git-stash-is-shared-by-every-worktree.md)).

## Facts and assumptions

Checked in this session on `next-release@a4f4cb8`. The planner opened each line cited or ran the command quoted. Three experiments were run in the session's scratch folder, outside the repository, with the libraries installed there from npm; their results are quoted as "ran".

**How an optional package is built here**

- F-1: `packages/map` is the smallest optional package. Its `exports` holds one entry with `types`, `import` and `require`; it publishes with provenance; it lists `@ship-it-ui/ui` and `@ship-it-ui/icons` as `workspace:*` peers (and again as devDependencies); its build keeps `react`, its engine and every `@ship-it-ui/*` import external. Evidence: `packages/map/package.json:26`, `packages/map/package.json:39`, `packages/map/package.json:52`, `packages/map/tsup.config.ts:12`.
- F-2: a third-party library the package wraps completely is a plain dependency (`@xyflow/react` in `graph-editor`); the one optional peer in the repository is `next` in `@ship-it-ui/next`, which also has the one JavaScript subpath export. Evidence: `packages/graph-editor/package.json:58`, `packages/next/package.json:65`.
- F-3: `graph-editor` already exports a file named `./styles.css`, and it is imported from JavaScript. Evidence: `packages/graph-editor/package.json:33`.
- F-4: published peers are exact versions. Evidence: ran: `npm view @ship-it-ui/map peerDependencies --json` → `"@ship-it-ui/ui": "0.0.21", "@ship-it-ui/icons": "0.0.15"`.
- F-5: the release workflow publishes every package under `packages/` with one npm token and provenance; nothing in it names a package. Whether that token may create a package that does not exist yet cannot be seen from the repository. Evidence: `.github/workflows/release.yml:90`, `.github/workflows/release.yml:103`, `.github/workflows/release.yml:107`.
- F-6: two workflows list packages by name: the docs build on pull requests, and the uploaded build outputs. CI runs on Node 22 and 24. Evidence: `.github/workflows/pages.yml:24`, `.github/workflows/ci.yml:129`, `.github/workflows/ci.yml:76`.
- F-7: `docs-site` and `branded-fixture` are ignored by changesets. Evidence: `.changeset/config.json:10`.

**How a package's classes reach a consumer**

- F-8: `@ship-it-ui/ui` compiles its own classes for a consumer through an `@source` line inside the CSS file it exports. The docs site uses the in-repository entry, which scans the source of `ui`, `shipit` and the docs site only. Evidence: `packages/ui/src/styles/globals.css:22`, `packages/ui/src/styles/globals.workspace.css:16`, `apps/docs-site/app/globals.css:12`.
- F-9: an `@source` line in a CSS file imported from a package resolves relative to that file, through symlinks and in both node_modules layouts; the file must be listed in the package's `exports`; and the same file imported from JavaScript compiles nothing. Evidence: ran: `node run.cjs` (scratch experiment: Tailwind 4.3.3 through `@tailwindcss/postcss`, a package whose CSS file holds `@source './dist/**/*.js';`, in a hoisted and in a pnpm-isolated layout) → classes generated in both; with no `exports` entry, the build fails with `"./styles.css" is not exported under the condition "style"`; imported on its own, 66 bytes and no classes.
- F-10: the installation page says nothing needs configuring, and the `ui` README shows the `@source` line a consumer adds for `shipit`. Evidence: ran: `sed -n '27,29p' "apps/docs-site/app/(docs)/get-started/installation/page.mdx"` → "The library ships its own `@source` directives … Nothing extra to configure."; `packages/ui/README.md:59`.
- F-11: the branded test app compiles its stylesheet with `@tailwindcss/node` and builds the list of classes itself from `ui`'s build output, so it does not run Tailwind's own scanner. Evidence: `apps/branded-fixture/fixture.test.ts:135`, `apps/branded-fixture/fixture.test.ts:140`.

**The docs site**

- F-12: props tables are built from a fixed list of package source folders. Evidence: `apps/docs-site/scripts/build-docgen.ts:19`.
- F-13: the navigation is one file; `Map` sits in a group of its own under Patterns, and component pages are grouped under "Display". Evidence: `apps/docs-site/content/navigation.ts:229`, `apps/docs-site/content/navigation.ts:110`.

**What `ui` and `icons` have and lack**

- F-14: `ui` has no clipboard code apart from a paste handler. Evidence: ran: `grep -rl "clipboard" packages/ui/src --include='*.tsx' --include='*.ts'` → `packages/ui/src/components/OTP/OTP.tsx`.
- F-15: the status region that follows the 100ms rule is private to `DataState`. Evidence: `packages/ui/src/patterns/DataState/DataState.tsx:120`, `packages/ui/src/patterns/DataState/DataState.tsx:127`, `packages/ui/src/patterns/DataState/DataState.tsx:180`.
- F-16: a `Field` holds its label's id in its context, and the package exports only `useFieldControl` from it. Evidence: `packages/ui/src/components/Field/field-context.tsx:16`, `packages/ui/src/components/Field/index.ts:3`.
- F-17: `Textarea` binds itself to the `Field` around it. Evidence: `packages/ui/src/components/Textarea/Textarea.tsx:54`.
- F-18: `TabsContent` passes its props to Radix. Radix keeps a force-mounted panel in the page without hiding it, and gives every panel `tabIndex: 0`. Evidence: `packages/ui/src/patterns/Tabs/Tabs.tsx:220`, `node_modules/@radix-ui/react-tabs/dist/index.mjs:168`, `node_modules/@radix-ui/react-tabs/dist/index.mjs:175`, `node_modules/@radix-ui/react-tabs/dist/index.mjs:177`.
- F-19: `TextLink` has `outline-none` with a shadow ring and no forced-colours outline, and a physical left margin on its external mark; it marks an external link, opens it in a new tab and extends its name. Evidence: `packages/ui/src/components/TextLink/TextLink.tsx:12`, `packages/ui/src/components/TextLink/TextLink.tsx:88`.
- F-20: `isInternalHref` is exported and treats hash-only, protocol-relative and scheme URLs as not internal. Evidence: `packages/ui/src/components/LinkProvider/LinkProvider.tsx:83`.
- F-21: baseline on `a4f4cb8`. Evidence: ran: `pnpm test:force` → 18 of 18 tasks, 2,783 tests (`@ship-it-ui/ui` 2,100; tokens 322; shipit 213; graph-editor 42; icons 25; cytoscape 25; next 25; branded-fixture 17; graph-tokens 11; map 3); ran: `pnpm typecheck:force` → 19 of 19; ran: `pnpm lint` → 19 of 19; ran: `pnpm build --force` → 10 of 10; ran: `pnpm format:check` → passes.
- F-22: the icon set has `copy`, `check` and `moreVertical` and no grip; a glyph is added from the installed `@iconify-json/lucide` package, with no network. Evidence: `packages/icons/src/icon-manifest.ts:83`, `packages/icons/src/icon-manifest.ts:71`, `packages/icons/src/icon-manifest.ts:81`; ran: `grep -c "grip" packages/icons/src/icon-manifest.ts` → 0.
- F-23: a Radix dropdown menu opens on `pointerdown` unless a handler passed by the caller prevents the default, and returns focus to its trigger on close. Evidence: `node_modules/@radix-ui/react-dropdown-menu/dist/index.mjs:77`, `node_modules/@radix-ui/react-dropdown-menu/dist/index.mjs:114`.
- F-24: a generic component in `ui` is a plain function that takes `ref` as a prop. Evidence: `packages/ui/src/patterns/DataTable/DataTable.tsx:323`.
- F-25: the type scale has a size for monospace text, 11px. Evidence: `packages/ui/src/styles/globals.base.css:110`, `packages/tokens/styles/tokens.css:17`.
- F-26: the voice guide has no line for copying, moving or previewing. Evidence: ran: `grep -n -i "cop\|drag\|preview\|move" "apps/docs-site/app/(docs)/foundations/voice-and-content/page.mdx"` → no match.

**The libraries**

- F-27: `@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0 and `@dnd-kit/utilities` 3.2.2 are the latest of the classic line, unchanged since 2024-12, shipped as CommonJS and ES modules; the library's own docs now call this line "Legacy" and recommend `@dnd-kit/react`, which is at 0.5.4 and renamed public types in 0.4.0. Evidence: ran: `npm view @dnd-kit/core version time.modified` → 6.3.1, 2024-12-05; ran: `npm view @dnd-kit/react version` → 0.5.4.
- F-28: jsdom 29.1.1, which the tests run in, has `PointerEvent`. Evidence: ran: `ls node_modules/jsdom/lib/jsdom/living/events/PointerEvent-impl.js` → the file exists.
- F-29: `react-markdown` 10.1.0 and `remark-gfm` 4.0.1 are ES modules only. Evidence: ran: `npm view react-markdown type exports` → `module`, `./index.js`; ran: `npm view remark-gfm type` → `module`.
- F-30: an ES-module-only package whose `exports` entry has `import` and `default` can be loaded with `require()` on Node 24, exactly where a CommonJS build that requires ES-module-only dependencies would work; with `import` alone it fails. Evidence: ran: `node test.cjs` (scratch experiment, Node 24.14) → both load; `ERR_PACKAGE_PATH_NOT_EXPORTED` with `import` alone.
- F-31: Mermaid 12.4.1 is ES modules only and needs Node 22.12 or later; a 13 beta exists. Evidence: ran: `npm view mermaid version type engines` → 12.4.1, `module`, `node >=22.12.0`.
- F-32: on Mermaid 12.4.1 in Chrome 159, reading eight colour tokens from a diagram's own element, converting each to a hex colour on a 1×1 canvas, and calling `initialize` then `render` inside one queue draws each of two `data-theme` scopes in its own colours, and a new render after the theme changes takes the new colours. `oklch()` and `var()` values make `initialize` throw "Unsupported color format". Without the queue, an `await` between `initialize` and `render` drew the light diagram in dark colours. Evidence: ran: `node final-verify.mjs` (scratch experiment) → five diagram types in two scopes, no off-theme colour in 10 cases.
- F-33: `securityLevel: 'strict'` alone does not make diagram text safe. Front matter and directives in the text changed the theme, look, layout, `htmlLabels`, `fontFamily` and `themeCSS`; a `url()` in `themeCSS` or `fontFamily`, and an `<img>` or an inline style in a label, each sent a request to another host. Adding the keys to Mermaid's `secure` list and passing a `dompurifyConfig` stopped all of them. Two things remained: an image shape (`A@{ img: "https://…" }`) is fetched while the diagram is drawn, and `click A href "https://…"` produces a real link. No script ran in any case. Evidence: ran: `node q8.mjs`, `node q8b.mjs`, `node q8c.mjs` (scratch experiment) → as stated.
- F-34: `mermaid.render` accepts only ids made of letters, digits, `_` and `-`; an id such as `:r1:` throws and leaves an element in `<body>`; reusing an id removes the earlier diagram. With `suppressErrorRendering` a failed render leaves nothing behind and does not break the next. `parse(text, { suppressErrors: true })` returns `false` for text that does not parse. Evidence: ran: `node q6q7.mjs` (scratch experiment) → as stated.
- F-35: a diagram's SVG has `width="100%"` and an inline `max-width`, so it shrinks in a narrow container; `accTitle` and `accDescr` in the text become `<title>` and `<desc>`. The whole of Mermaid, minified, is 1,608 KiB compressed in 112 files; a first flowchart loads 719 KiB compressed with the default ELK layout and 274 KiB with `layout: 'dagre'`. Evidence: ran: `node q9.mjs`, `node q10.mjs` (scratch experiment) → as stated.
- F-36: with `@dnd-kit/core` 6.3.1 and `@dnd-kit/sortable` 10.0.0 on React 19.3.1 in Chrome 159, a plain button that carries dnd-kit's pointer listeners and opens a Radix dropdown menu from its `onClick` works as both drag handle and menu button, when the menu is rendered only for the open item and anchored to a hidden element laid over the button. A drag never opens the menu (dnd-kit stops the click that ends a drag), a click or a 2px press opens it, Enter, Space and ArrowDown open it, a touch drag does not scroll the page, and a card moved to another column gets focus back on its handle when the menu's `onCloseAutoFocus` focuses the handle by id. Two details were needed: the menu must be closed before the move runs, and a keyboard open must move focus to the first item itself. Evidence: ran: `node suiteA.mjs detached2`, `node suiteB.mjs`, `node probeD.mjs` (scratch experiment) → 15 of 15 checks pass.
- F-37: on a board of 6 columns of 200 cards, one Radix menu root per card costs about 4.8ms on every keystroke anywhere on the page and 588ms of script for a 300px drag; rendering the menu only for the open card costs 0ms and 232ms. Evidence: ran: `node perf.mjs` (scratch experiment, production React build, median of 3 runs) → as stated.
- F-38: a unit test can drive a real pointer drag through the real `DndContext` in jsdom with `fireEvent`: `pointerDown` on the handle with `isPrimary: true` and `button: 0`, a small `pointerMove` on `document` to pass the 4px threshold, the real `pointerMove`, then `pointerUp`, on rectangles stubbed through `Element.prototype.getBoundingClientRect`. dnd-kit keeps a click blocker on `document` for 50ms after a drag, so the next test must wait 60ms or use fake timers; Escape must carry `code: 'Escape'`. Evidence: ran: `npx vitest run` ten times (scratch experiment, vitest 5.1.2, jsdom 29.1.1) → 5 of 5 tests pass in 10 of 10 runs.
- F-39: a board that copies its props into local state on every render loses a drag in progress when its parent renders again; skipping that copy while a drag is active keeps it. Evidence: ran: `node suiteB.mjs` (scratch experiment, the parent re-rendering equal data every 200ms during a drag) → the card stayed in its new column in 10 of 10 samples only with the copy skipped.
- F-40: a trial board built on the same libraries passes its drag tests in jsdom: a card dragged to another column and into an empty one, a closed column refusing a card while the pointer is over it, and a redraw during a drag. A board that copies its props into its layout during a drag still passes a plain drop check there, so the test must also check that the dragged element is the same one. Evidence: ran: `npx vitest run` five times (scratch experiment, a trial board on `@dnd-kit/core` 6.3.1) → 8 of 8 tests pass in each run.

**Assumptions**

- A-1: the npm token may publish a package that does not exist yet (F-5). If wrong, the first release of the two packages fails and nothing else does, but the public docs already tell readers to install them: `.github/workflows/pages.yml` deploys the docs on every push to `main`, so the pages go live when the pull request merges, before any release. Settled by the maintainer confirming, in npm's token settings, that `NPM_TOKEN` may create packages under `@ship-it-ui`, before the pull request is merged; nothing in this plan publishes.
- A-2: the docs site (Next 16, static export) builds with a lazy `import('mermaid')` in a client component. If wrong, the Mermaid docs page cannot show live diagrams. Settled by T13's docs build, which stops and reports if it fails.
- A-3: a screen reader announces the move messages, the copy confirmation and the diagram's name as intended. If wrong, a screen-reader user is not told a move happened. No test can hear one; settled by the maintainer listening (Verification).
- A-4: the classic dnd-kit line keeps working on React 19. If wrong, dragging breaks and the menu still works. It runs on React 19.3 in a branded consumer today and in this plan's browser experiment (F-36). Settled by T10's tests and the browser check; a later React major is a revisit trigger (Approach).

## Approach

### Where things live

| Thing                                                                              | Package                                         | Why there                                                                                     |
| ---------------------------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `CopyButton`, `CodeBlock`, `StatusRegion`, `useFieldLabelId`, the `TextLink` fixes | `@ship-it-ui/ui`                                | No library needed; used without Markdown (a URL to copy); one status region for every package |
| `grip` glyph                                                                       | `@ship-it-ui/icons`                             | Icons live in one package                                                                     |
| `SortableList`, `Board`                                                            | new `@ship-it-ui/boards`                        | Both need the drag library; a board is sortable lists side by side                            |
| `Markdown`, `MarkdownField`                                                        | new `@ship-it-ui/markdown`                      | Both need the Markdown parser                                                                 |
| `MermaidDiagram`, `mermaidFence`                                                   | `@ship-it-ui/markdown/mermaid` (a second entry) | Mermaid is large and optional; only this entry imports it, lazily, and it is an optional peer |

The drag library and the Markdown parser are plain dependencies, hidden completely: no type of theirs appears in a public prop, as `graph-editor` does with its engine (F-2). Mermaid is a peer, optional, because the consumer chooses whether to install it (F-2).

### Moving an item: one handle, two means

Each item has one handle, a button named "Move {label}" showing the `grip` glyph.

- **Dragging** it with a pointer or a finger moves the item (dnd-kit's `PointerSensor`, 4px of travel before a drag starts, `touch-action: none` on the handle only).
- **A click, Enter, Space or ArrowDown** on it opens a menu: "Move up", "Move down", "Move to top", "Move to bottom"; on a board, a group "Move to the top of" with one item per other column that takes drops; and "Move to…", which opens a small dialog with a position field (and a column field on a board) for an exact place.

There is no keyboard dragging mode, no dnd-kit `KeyboardSensor`, and none of dnd-kit's own screen-reader text. WCAG 2.5.7 requires a way to move things without dragging, and its Understanding document names a menu on a board as sufficient and says a keyboard alternative alone is not; so the menu must exist, and once it does it serves keyboard and screen-reader users with ordinary menu semantics. The prior art's keyboard dragging needed stubbed geometry to test and had a timing race.

**The mechanism** (F-36, F-37). The handle is a plain button carrying dnd-kit's pointer listeners. The list or board remembers which item's menu is open, and renders a `DropdownMenu` only for that item, anchored to a hidden element laid over the handle. So no item carries a menu until it is opened: on a board of 1,200 cards that removes 4.8ms from every keystroke on the page and more than halves the script time of a drag. The fallback, also proven in a browser, is to make the handle itself the Radix trigger, with `onPointerDown` calling dnd-kit's listener and then `preventDefault()`, and the menu opened from `onClick`.

**Telling the user** (the pending-move model). The component cannot know whether its caller will apply a move, apply it later, refuse it, or put it back after a failed save, and a person may make a second move before the first is answered. So it remembers each move it reported, by item id, and:

- when the data shows the item at that place (at its index, or between the same neighbours), it announces "Moved {label} to position 2 of 5." (or "…to In progress, position 1 of 3.") and, after a menu or dialog move, puts focus on the item's handle at its new place;
- when the caller's callback returns `false`, it announces at once "{label} was not moved. …" with where it is;
- when the data changes and the item is somewhere else, it announces "{label} was not moved. …", unless a move reported before it is still pending: a caller that saves first answers moves in order;
- when 10 seconds pass with no answer, it announces "{label} was not moved. …", and a dragged item is shown back where it was before its drop;
- when a later change puts a moved item back where it came from, it announces "{label} was put back. …".

Every move, by drag, menu or dialog, is computed against the order on screen (the data, or the dropped order still shown after a drop), and a drag starts from it, so a move made after a drop the caller has not applied yet carries that drop. A dragged move that is refused or not answered puts the screen back to the order shown before that drop, not to the data, while another drop is still waiting, so the waiting drop stays in place. A menu move is shown only once the data shows it, so callers are told to apply each move as soon as they can.

Announcements go through `ui`'s `StatusRegion`, exported for this.

### The drag library

The classic dnd-kit line (`@dnd-kit/core` 6.3.1, `@dnd-kit/sortable` 10.0.0, `@dnd-kit/utilities` 3.2.2), at exact versions. The deciding factor: it is known to work on React 19.3, it is the API every builder and reviewer knows, and this plan's two mechanisms were proven on it (F-36, F-38). Its docs call it "Legacy" (F-27); the package hides it, so moving to `@dnd-kit/react` is an internal change. Revisit when `@dnd-kit/react` reaches 1.0, when a React major breaks the classic line, or when a board needs fixed-height scrolling columns (the newer line draws the dragged item in the top layer).

The line's known gaps are each handled and tested here: Escape during a drag would close a `Drawer` around the board (guarded by a window capture listener, as [radix-dialog-takes-escape-before-a-controls-own-handler](../scars/radix-dialog-takes-escape-before-a-controls-own-handler.md) says); its announcements read raw ids (switched off); it ignores reduced motion (transitions off under `prefers-reduced-motion`).

### Markdown

`react-markdown` with `remark-gfm`, and nothing that parses raw HTML. The component's props do not expose the parser: there is no `components` or plugin prop, so the parser can be replaced later. What a caller can change is the heading level the text starts at, the text size, whether images load, how a URL is rewritten, how a code fence of a given language is drawn, and every label.

Defaults that protect a reader of text the application did not write:

- raw HTML is shown as text;
- a link or image URL is kept only if it is relative or uses `http`, `https`, `mailto` or `tel`; a caller's `transformUrl` runs first and this check always runs after it.

**Images load by default**, the maintainer's choice: an image is an `img` with `loading="lazy"`, `decoding="async"` and `referrerPolicy="no-referrer"`. `images={false}` draws every image as a link to it, and a function of the address decides image by image (`images={isInternalHref}` allows only the app's own site). A remote image in text written by a tool is the best-known way such text leaks data to another host: it tells the image's host who read the page, and its address can carry data out. So the JSDoc, the docs page and the README each tell a caller that shows text written by tools or by other people to pass `images={false}` or `images={isInternalHref}`. Mermaid's refusal of image shapes (`allowImages`, below) is a separate setting and stays off by default.

### Mermaid

Proven in a browser on Mermaid 12.4.1 (F-32 to F-35). For each diagram, inside one queue for the whole page: read eight colour tokens from the diagram's own element (so the nearest `data-theme` scope decides), convert each to a hex colour, parse the text, then call `mermaid.initialize` with those colours and, with no `await` in between, `mermaid.render`. The queue is needed because Mermaid's settings are global.

`securityLevel: 'strict'` is not enough (F-33), so three layers protect a reader:

1. **Settings the diagram cannot change.** `initialize` is given a `secure` list that holds every setting Mermaid has: a written list (theme, colours, CSS, fonts, look, layout, HTML labels and the rest) joined with every top-level key of the installed Mermaid's own default settings, read when it draws, so every per-diagram section (`sankey`, `journey`, `c4` and the others, and any a later 12.x adds) is locked too. Settings written in a diagram's text are ignored. It is also given a `dompurifyConfig` that removes images, links, styles and nested SVG from labels.
2. **A check before drawing.** Text that asks for an image (`img:` in a shape), or that uses a CSS function that loads from an address (`url(`, `image-set(` and the like, `@import`, or an escape in a style statement), is not drawn; its source is shown with the reason. These are requests the settings cannot stop: the first was found by the experiment (F-33), the second by the security review of the built component, which showed a state diagram's `classDef` loading from another host while Mermaid draws.
3. **A second cleaning of the SVG**, with DOMPurify as this package's own dependency, before it is put in the page: it unwraps links, removes form controls, media, image maps, dialogs and disclosures (`details`, `summary`), keeps no address attribute that does not point inside the diagram (or is a `data:` image), and keeps no CSS call that could load from an address (only `url(#…)` stays). It cleans the copy placed in the page whatever any other code has set, and that is all it protects: it cannot stop a request Mermaid makes while it draws in its own temporary element in `body`. Only layers 1 and 2 and a Content-Security-Policy stop those, so an app that shows diagrams written by others must not call `mermaid.initialize`, `run` or `render` anywhere else (another call can restore Mermaid's defaults while this entry draws). The job parses first, then calls `initialize` and `render` with no `await` between them, which keeps that gap as small as it can be.

The README says plainly what this does and does not promise, and recommends a Content-Security-Policy with `img-src`, `media-src` and `form-action` as the backstop.

Other choices: `look: 'classic'` (the new default look adds grey shadows, F-32); `layout: 'dagre'` by default, 274 KiB against 719 KiB for a first flowchart (F-35), with a `layout` prop for `'elk'`; ids from a counter (F-34); the diagram's name and description taken from `accTitle` and `accDescr` when the text has them; a "Show source" disclosure always present; three failure states (could not load, did not parse, could not be drawn), because blaming an author for a failed download is a false accusation.

### Packaging

- Each new package ships `tailwind.css`, holding one line: `@source './dist/**/*.js';`. It is listed in `exports` and `files`, and a consumer adds `@import '@ship-it-ui/boards/tailwind.css';` to the CSS file where Tailwind is set up (F-9). The name says what it is for; it is not `styles.css`, which in `graph-editor` is imported from JavaScript (F-3), and a JavaScript import of this file would compile nothing.
- `@ship-it-ui/boards` is built as ES modules and CommonJS, like its siblings. `@ship-it-ui/markdown` is ES modules only, with `import` and `default` conditions: its dependencies are ES modules only, and that form loads with `require()` wherever a CommonJS build of it could (F-30).
- The docs site and the branded test app import the two `tailwind.css` files exactly as a consumer does, which is the proof that the path works.

### How it is verified

- Pure functions for every move calculation, with table tests.
- Component tests in jsdom for what a user can do without a mouse: the menu, the dialog, callbacks, announcements, focus, closed columns, redraw and put-back.
- Real pointer drags through the real `DndContext` in jsdom, on stubbed rectangles (F-38): the callback's payload, no menu after a drag, Escape, a redraw during a drag. The drag library is not mocked.
- For Markdown, what must never render, as well as what must. For Mermaid, the settings passed, the check before drawing and the cleaning of the SVG, with Mermaid itself mocked.
- A browser, by the executing session and the reviewers, for what jsdom cannot see: real geometry and touch, the 1,200-card board, real Mermaid drawing in two theme scopes, and the attack list against a real Mermaid.

### Three phases and a cut line

1. **`ui` additions and Markdown** (T1 to T8).
2. **Boards** (T9 to T12).
3. **Mermaid** (T13), then the wrap-up (T14, T15).

If the Mermaid phase has to be cut, T13 is left out and T14 and T15 are built without their Mermaid parts; nothing else depends on it, and a consumer can pass its own diagram renderer through `fences`. That decision is the maintainer's.

### Alternatives considered

- **Keyboard dragging as in the prior art, without a menu.** Familiar, but it does not meet WCAG 2.5.7, and it is the part of the prior art that was hardest to test.
- **Keyboard dragging and the menu.** More for keyboard power users; it needs a second control or a key conflict on the one handle, and the stubbed-geometry tests. It can be added later without changing the API.
- **`@dnd-kit/react` (the newer line).** Maintained, and recommended by its own docs; but 0.x, with public types renamed between minors, and no proof here.
- **One Radix menu per item.** Simpler code; measured too slow on a large board (F-37).
- **`CodeBlock` and `CopyButton` in the Markdown package.** They need no library and are useful alone; the maintainer chose `ui` (OQ-9).
- **Mermaid detected automatically by `Markdown`.** A bundler would then need `mermaid` installed for every consumer of the package.
- **Images off by default.** This plan proposed it, because a remote image is the best-known way text written by a tool leaks data to another host, and turning a default off after a release breaks callers. The maintainer chose on by default, the familiar Markdown behaviour. A caller showing text from tools passes `images={false}`, or `images={isInternalHref}` to allow its own site's images only.
- **A CommonJS build of the Markdown package.** It reaches no one the ES-module build would miss (F-30), and tsup's CommonJS output copies shared modules into each entry.
- **Everything in `ui`.** Against the package-split decision.

### Premortem

Suppose both packages shipped and adopting them failed. The three most likely reasons, and what this plan does about each:

1. **Components arrive unstyled, or the build fails.** A consumer imports the CSS file from JavaScript, or the `exports` entry is missing. → The file is named `tailwind.css`, is in `exports`, is documented only as a CSS `@import`, and the docs site and the test app build through it (AC-3, AC-25).
2. **The board fails with real data and real hands.** → The 1,200-card measurement decided the mechanism (F-37); the browser check repeats it on the built component and tries touch (Verification); a put-back is announced (AC-17).
3. **The Markdown package is not trusted for text shown to other people.** → Raw HTML is shown as text and URLs are checked (AC-8). Images load by default, so the `images` JSDoc, the docs page and the README each give the one line that turns them off for text from tools (`images={false}`, or `images={isInternalHref}` for the app's own images). Mermaid is hardened in three layers, still refuses image shapes by default, and is tested against an attack list in a real browser (AC-23).

## Risks and rollback

| Risk                                                                                                                                 | Handled by                                                                                                                                                                                                                                                                                                                                    | Noticed by                                                                                                                                                                                      |
| ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The detached menu misbehaves once built on `ui`'s `DropdownMenu` wrappers                                                            | T10 proves it in tests and names the fallback; the browser check covers what jsdom cannot                                                                                                                                                                                                                                                     | T10's tests; the browser check                                                                                                                                                                  |
| A real pointer drag cannot be driven in jsdom inside this repository's test setup                                                    | F-38 shows it working on the same vitest and jsdom versions; T10 builds the helper first                                                                                                                                                                                                                                                      | T10's first test                                                                                                                                                                                |
| Mermaid's settings or defaults change in a later 12.x or in 13                                                                       | The peer range starts at `^12.4.1`, the version checked; `secure` takes every top-level key of the installed Mermaid's defaults; `secure-config.test.ts` checks those defaults against the installed Mermaid; the second cleaning cleans the copy in the page whatever the settings are, though it cannot stop a request made during the draw | `secure-config.test.ts` in CI on the Dependabot pull request that brings each Mermaid bump alone; the maintainer's check in the Markdown README's "Upgrading Mermaid", run on that pull request |
| A request still leaves the page from a diagram, by a route not in the attack list                                                    | Stated in the README; a CSP with `img-src`, `media-src` and `form-action` is recommended; the pre-check refuses `img:`                                                                                                                                                                                                                        | A consumer's CSP reports; a private report through the repository's security policy (`.github/SECURITY.md`: private vulnerability reporting), which the Markdown README asks for                |
| An app shows text written by tools or by other people with images on, the default, and an image tells another host who read the page | The `images` JSDoc, the Markdown docs page and the README each say to pass `images={false}`, or `images={isInternalHref}` for the app's own images, for such text; an `img` loads lazily and sends no referrer; a CSP `img-src` is the backstop                                                                                               | Review of the consumer's adoption; a consumer's CSP reports                                                                                                                                     |
| The first publish of two new packages fails because the npm token cannot create packages                                             | A-1; the maintainer confirms the token before the merge, since the docs go live at merge                                                                                                                                                                                                                                                      | The maintainer's check; else the release workflow                                                                                                                                               |
| The docs site's build breaks on an ES-module-only package or on the lazy Mermaid import                                              | T1 builds the docs with the empty packages; T13 builds them with Mermaid                                                                                                                                                                                                                                                                      | Those tasks' Verify                                                                                                                                                                             |
| Moving `StatusRegion` changes `DataState`                                                                                            | `DataState`'s tests stay unedited (AC-1)                                                                                                                                                                                                                                                                                                      | T3's Verify                                                                                                                                                                                     |

Rollback: every task is one commit on `next-release` and can be reverted on its own. The two packages are new and unpublished; removing them is deleting two folders, two lines of CSS and their docs. Nothing here migrates data or deletes anything.

After the first publish, rollback is fixing forward: a problem gets a patch release. For a security fix, the affected `@ship-it-ui/markdown` versions are marked with `npm deprecate` pointing at the fixed one, and an advisory is published from the repository's Security tab; when a Mermaid version is the cause, the patch also narrows the `mermaid` peer range to the versions that pass.

## Specification

### Requirements

**`ui` and `icons`**

- FR-1 (SC-5, SC-8): `StatusRegion` is a public component of `@ship-it-ui/ui`: a visually hidden `role="status"` element that is empty when it mounts, takes its `message` 100ms later, and then shows each new message in the render that changes it. `DataState` uses it and renders what it rendered before.
- FR-2 (SC-4): `useFieldLabelId()` returns the id of the label of the `Field` around the caller, or `undefined`; it registers nothing with the field.
- FR-3 (SC-3): `TextLink` takes `focus-visible:outline-hidden`, and the gap before its external mark is `ms-[2px]`.
- FR-4 (SC-5): `CopyButton` copies `value` (a string, or a function called when pressed) to the clipboard. On success it shows the `check` glyph and announces `copiedLabel` for `resetAfter` milliseconds (2,000 by default) and calls `onCopy`; on failure, or where there is no clipboard, it announces `failedLabel` and calls `onError`. Without `children` it is an icon button named by `copyLabel`; with `children` it shows them beside the glyph. It needs no `ToastProvider`.
- FR-5 (SC-5): `CodeBlock` shows `code` in a monospace block inside a named, focusable scroll area (`role="group"`, not a landmark), named by its `title` when it has one and by `codeLabel` otherwise, with an optional `title`, `language` label and copy button in a header outside the scroller. `wrap` wraps long lines; `maxHeight` bounds the height; `children` replace the plain text shown, while `code` is still what is copied.
- FR-6 (SC-1): `@ship-it-ui/icons` has a `grip` glyph (Lucide's `grip-vertical`).

**The two packages**

- FR-7 (SC-7): `packages/boards` and `packages/markdown` exist, built on `packages/map`'s template: `@ship-it-ui/boards` as ES modules and CommonJS; `@ship-it-ui/markdown` as ES modules only, with `import` and `default` conditions. Each exports `./tailwind.css`, holding `@source './dist/**/*.js';`. The docs site depends on both, imports both `tailwind.css` files in its stylesheet, and lists both in its props-table script. The two workflows that list packages list them. Each has an "Initial release" changeset.

**Markdown**

- FR-8 (SC-3): `Markdown` renders its `children` (a string of GitHub-flavoured Markdown) as headings, paragraphs, lists, task lists, block quotes, rules, emphasis, strikethrough, inline code, code blocks, tables, links, images and footnotes, each with token classes, in a root `div` that takes `className` and `size` (`'md'` body text, or `'sm'`).
- FR-9 (SC-3): raw HTML in the text is shown as text. A URL is kept only if it is relative or its scheme is `http`, `https`, `mailto` or `tel`; a caller's `transformUrl(url, kind)` runs before that check, and returning `null` drops the URL. With `images` unset or true, or a function that returns true for its URL, an image is an `img` with `loading="lazy"`, `decoding="async"` and `referrerPolicy="no-referrer"`; with `images={false}`, or a function that returns false for its URL, it is drawn as a link to it named by its alt text.
- FR-10 (SC-3): a link is a `TextLink`. An internal path goes through the app's `LinkProvider`; a hash link stays in the tab; an `http`, `https` or protocol-relative URL is `external` (new tab, `noopener noreferrer`, the external mark and words); a `mailto` or `tel` link is a plain link. A link whose URL was dropped renders its text without a link.
- FR-11 (SC-3): a top-level `#` heading renders at `headingLevel` (2 by default) and deeper headings one level lower each, never below `h6`; headings are styled by their depth in the text. Footnote ids carry a prefix unique to the instance, and the footnotes heading takes its text from `labels` and its level from `headingLevel`. A table and a code block each sit in a named, focusable scroll area (`role="group"`, not a landmark, so a document with many of them gives no duplicate landmark). Block elements take `dir="auto"` and code `dir="ltr"`. Blank text renders nothing. Text nested more than 64 levels deep, or that makes the parser throw, renders as its raw text in a `pre` with `dir="auto"`, on the client and on the server, and never throws. The component is memoised.
- FR-12 (SC-3, SC-5): a fenced code block renders `CodeBlock` with its language as the label. `fences` maps an info string's first word to a function that renders that fence from `{ code, language, meta }` instead; its key `'*'`, when given, renders every code block that no other key names, including one with no language (the place for a caller's syntax highlighting).
- FR-13 (SC-4): `MarkdownField` is a textarea with "Write" and "Preview" tabs. It takes `ui`'s `Textarea` props; `value` or `defaultValue`; `onValueChange`; `rows` (8 by default); `renderPreview`; and `labels`. The textarea stays in the page, hidden, while Preview is shown, so its form value, its `Field` label and its validation keep working; an `invalid` event on it shows Write again. The tab list is named from the `Field`'s label when there is one. The two tabs and the Preview panel show focus in forced colours. Preview of blank text says "Nothing to preview yet."

**Boards**

- FR-14 (SC-1, SC-2): pure functions compute every move: the order after moving an item within a list; the columns after moving a card to a place in another column; the `afterId` and `beforeId` of a place; where an item is; which menu moves are possible for an item (first, last, alone, closed columns); and what to announce, in `feedback.ts`: each item's reported move is kept on its own, by item id, until the data shows it at its place (its index, or between the same neighbours), the caller refuses it, ten seconds pass, or a data change leaves it elsewhere while no move reported before it is pending.
- FR-15 (SC-1): `SortableList` renders a `ul` of rows, each a handle and the caller's content. The handle is a button named "Move {label}". Dragging it reorders; a click, Enter, Space or ArrowDown on it opens a menu with "Move up", "Move down", "Move to top" and "Move to bottom", the ones that cannot apply disabled. Each completed move calls `onReorder(ids, move)` once, with every id in the new order and `{ id, from, to, afterId, beforeId }`; a drop in place, a drop with the pointer outside the list, a cancelled drag and a closed menu call nothing. `onReorder` may return `false` to refuse the move. Every move, by drag, menu or dialog, is computed against the order on screen (the data, or the dropped order while it is shown), so a move made after a drop the caller has not applied yet carries that drop in its `ids`, `from`, `to`, `afterId` and `beforeId`; a menu move changes the order on screen only once the data shows it. After a drop the list keeps showing the dropped order while a dragged move in it is pending. When a dragged move is refused or not answered within 10 seconds, the list shows at once the order shown before that drop while another dragged move is still pending (so an earlier drop waiting for its save stays where it was dropped, and the next move still carries it), and the data when none is. `readOnly` renders the rows with no handle; `empty` is shown when there are no items.
- FR-16 (SC-1, SC-2): after a move is reported, the component announces through one `StatusRegion`: that the item moved, once the data shows it at its place (its index, or between the same neighbours); that it was not moved, at once when the callback returned `false`, when the data changes without it and no move reported before it is still pending, or when 10 seconds pass with no answer (and a dragged item is then shown back where it was before its drop); and that it was put back, when a later change returns it to where it came from. Each item's move is pending on its own, so two quick moves are each announced. Each sentence announced is also passed to `onAnnounce` when the caller gives it, so a page can show it. After a move from the menu or the dialog, focus is on the item's handle at its place.
- FR-17 (SC-2): `Board` renders a named `section` of columns, each a heading, an optional `header`, `lead` and `footer`, and a list of cards that fills the column. `renderCard` places the handle. A card moves within a column, to another column and into an empty one, by dragging or from the menu, which adds "Move to the top of" each other column that takes drops. A column with `acceptsDrop: false` takes no card except one that began the drag in it. Each completed move calls `onMove` once with `{ id, fromColumn, toColumn, index, afterId, beforeId }`; a drop with the pointer outside the board calls nothing; `onMove` may return `false` to refuse it. Every move is computed against the columns on screen, and a drag starts from them, so a card moved before the caller applied it stays in its new column during the next drag. The board is controlled: it keeps a drag going when its parent renders the same data again; after a drop it keeps showing the dropped place while a dragged move in it is pending; when a dragged move is refused or not answered within 10 seconds, it shows at once the columns shown before that drop while another dragged move is still pending (so an earlier drop waiting for its save stays where it was dropped, and the next move still carries it), and the data it is given when none is.
- FR-18 (SC-1, SC-2): "Move to…" in the menu opens a dialog titled "Move {label}" with a position field (1 to the number of places) and, on a board, a column field listing the columns the card may go to. "Move" reports the move as the menu does; "Cancel" and Escape report nothing. Focus returns to the handle. The "Move" and "Cancel" buttons and the column field show focus in forced colours (the column field's options do not: an existing gap in `ui`, OQ-11).
- FR-19 (SC-1, SC-2): Escape during a drag cancels the drag and does not close a `Drawer` or `Dialog` around the component. dnd-kit's own announcements and instructions are switched off. Under `prefers-reduced-motion` items do not animate. The menu takes the `data-theme` of the scope the handle is in. A board does not snap-scroll while a card is dragged. A dragged item is marked by an outline, not by a shadow alone.

**Mermaid**

- FR-20 (SC-6): `MermaidDiagram`, from `@ship-it-ui/markdown/mermaid`, draws `chart` with Mermaid, imported lazily in the browser, inside one queue shared by every diagram on the page. Its colours and font come from the diagram's own element, converted to hex. It is drawn again when a `data-theme` attribute changes anywhere in the document or the system colour scheme changes, if its own colours changed. `layout` is `'dagre'` by default, or `'elk'`. `mermaid` is an optional peer dependency of the package and is imported only by this entry.
- FR-21 (SC-6): after the text is parsed and immediately before `render`, with no `await` between the two, `initialize` is called with `securityLevel: 'strict'`, `suppressErrorRendering: true`, `startOnLoad: false`, `theme: 'base'`, `look: 'classic'`, a `secure` list holding the written list and every top-level key of `mermaid.mermaidAPI.defaultConfig` (so no setting, top-level or per-diagram, can be changed by the diagram's text), and the `dompurifyConfig` of F-33. Text that asks for an image in a shape, or that uses a CSS function that loads from an address (`url(`, `src(`, `image(`, `image-set(`, `cross-fade(`), `@import`, or a backslash in a style statement, is not drawn, unless `allowImages` is set; `allowImages` is the diagram's own setting, off by default, and `Markdown`'s `images` (on by default) does not change it. The SVG Mermaid returns is cleaned again with DOMPurify before it is put in the page: links are unwrapped; form controls, media elements, image maps, dialogs and disclosures (`details`, `summary`) are removed, with `tabindex`, `popover`, `popovertarget` and `usemap`; CSS keeps no `@import`, no `image()`, `image-set()`, `-webkit-image-set()` or `cross-fade()` call, and no `url()` but one that points inside the diagram (`url(#…)`); and no address attribute (`href`, `xlink:href`, `src`, `srcset`, `poster`, `background`, `action`, `formaction`, `data`, `ping`) is kept unless it points inside the diagram (`#…`), is a `data:` image, or, with `allowImages`, is an image shape's `http(s)` address. `bindFunctions` is never called. None of these can be changed through a prop, except `allowImages`. The second cleaning protects the copy put in the page only: it cannot stop a request Mermaid makes while it draws in its own temporary element in `body`, which only the settings, the check before drawing and a Content-Security-Policy stop; the docs say that an app showing diagrams written by others must not call `mermaid.initialize`, `mermaid.run` or `mermaid.render` anywhere else.
- FR-22 (SC-6): the diagram sits in a focusable region with role `img`, named by the diagram's `accTitle`, else by `label`, else "Diagram", and described by its `accDescr`. While loading it shows a skeleton. A "Show source" disclosure holds the source in a `CodeBlock`. On failure it shows the source and one of three messages: it could not be loaded, it did not parse (with the first line of the parser's message), or it could not be drawn; and a fourth when it was refused for asking for an image. Loading Mermaid that has not finished after 20 seconds counts as "could not be loaded", and the wait for the page's fonts before a draw lasts 3 seconds at most, so a stalled download never leaves a diagram, or the ones queued behind it, loading for ever. Each failure calls `onError(reason, detail)` once, when given (`'blocked'`, `'load'`, `'parse'` with the parser's first line, or `'draw'`), so the app can count failures or offer a reload. A wide diagram scrolls; it is not shrunk.
- FR-23 (SC-6): `mermaidFence` is a fence renderer that draws a `mermaid` fence with `MermaidDiagram`, keyed by its text.

**Wrap-up**

- FR-24 (SC-7): the branded test app depends on both packages, imports both `tailwind.css` files, renders a `SortableList` and a `Markdown`, and its test compiles its stylesheet with Tailwind's own plugin and finds a class of each package.
- FR-25 (SC-7): the docs have a page with examples and props tables for `CopyButton`, `CodeBlock`, `StatusRegion`, `SortableList`, `Board`, `Markdown`, `MarkdownField` and `MermaidDiagram`, navigation entries for them, and an "Optional packages" section on the installation page; each package has a README with install steps, the `tailwind.css` line, and for Mermaid the security notes.

### Acceptance criteria

- AC-1 (FR-1): `packages/ui/src/components/StatusRegion/StatusRegion.test.tsx` shows the region empty at mount and on the server (`renderToString`), holding the message after 100ms, and following a changed message at once; `git diff a4f4cb8 --stat -- packages/ui/src/patterns/DataState/DataState.test.tsx` prints nothing and that file passes.
- AC-2 (FR-2, FR-3): `packages/ui/src/components/Field/Field.test.tsx` shows `useFieldLabelId()` returning the label's id inside a `Field` with a label, `undefined` inside one without and outside any, and no "Two controls claim one field" warning when a control and a caller of the hook share a field; `packages/ui/src/components/TextLink/TextLink.test.tsx` shows the two classes.
- AC-3 (FR-7): `pnpm exec turbo run build typecheck lint test --filter=@ship-it-ui/boards --filter=@ship-it-ui/markdown --filter=docs-site` passes; from `apps/docs-site`, both `import('@ship-it-ui/markdown')` and `require('@ship-it-ui/markdown')` load, and `require('@ship-it-ui/boards')` loads; `require.resolve` finds each package's `tailwind.css`; `pnpm install --frozen-lockfile` passes; `pnpm changeset status` lists both packages as patch.
- AC-4 (FR-4): `packages/ui/src/components/CopyButton/CopyButton.test.tsx`, with the clipboard stubbed, shows the text written; "Copied" in the status region and the `check` glyph, both gone after 2,000ms of fake time; a second press announcing again; a rejected write and a missing clipboard each announcing "Copy failed", calling `onError` and not `onCopy`; `value` as a function called at press time; the accessible name "Copy" without children; no timer left after unmount; and no accessibility violation.
- AC-5 (FR-5): `packages/ui/src/components/CodeBlock/CodeBlock.test.tsx` shows the code in a `pre`; a `group` named "Code" with `tabindex="0"`, and named by the `title` when one is given; the copy button outside that group, copying `code` even when `children` are shown; no header without `title`, `language` and with `copyable={false}`; `wrap` and `maxHeight` applied; and no accessibility violation, for one block and for two blocks in one container.
- AC-6 (FR-6): `packages/icons` tests pass, including its drift test; `grep -c "grip:" packages/icons/src/icon-manifest.ts` prints 1.
- AC-7 (FR-8): `packages/markdown/src/Markdown.test.tsx` shows each element of FR-8 rendered from Markdown text, each with a class, and none with a `node` attribute.
- AC-8 (FR-9): the same file shows `<script>` and `<img onerror>` in the text rendered as text with no such element; a paragraph around a bare `<x>` kept; `javascript:`, `data:` and `vbscript:` links rendered as text; `transformUrl` rewriting a link and an image, and dropping one by returning `null`; a `transformUrl` that returns `javascript:alert(1)` leaving a link's text with no link and an image with no `img` (the check runs after it); an image as an `img` with the three attributes by default; as a link named by its alt text, with no `img`, when `images` is `false`; when `images` is a function, an `img` for an address it returns true for and a link for one it returns false for; and, with `images={isInternalHref}`, an `img` for `/a.png`, a link for `//evil.example/a.png`, an `img` whose `src` is the same-site path `/%5Cevil.example/a.png` for `/\evil.example/a.png` written in the text (the parser escapes the backslash), and a link when `transformUrl` returns `/\evil.example/a.png` unescaped. `packages/markdown/src/safe-url.test.ts` covers the URL check as a table, including control characters and mixed case, and `isExternalUrl` as a table, with `http:a.example` and `HTTPS:/a.example` external.
- AC-9 (FR-10): the same file shows an internal path rendered by a `LinkProvider`'s component; a hash link with no `target`; an `https` and a `//host` link with `target="_blank"`, `rel="noopener noreferrer"` and the external words in its name; `mailto` and `tel` links with no `target`; and, with a second `LinkProvider` nested inside the first around `Markdown`, an internal path rendered by the inner provider's component, not the outer one's.
- AC-10 (FR-11): the same file shows `#` as `h2` by default and `h4` with `headingLevel={4}`, `######` never below `h6`; two `Markdown`s with footnotes on one page with no duplicate id (and the back-link of each pointing into its own); the footnotes heading's text from `labels`; a table and a code block each inside a `group` with a name and `tabindex="0"`; `dir="auto"` on a paragraph; nothing rendered for blank text; a parent rendering again with the same text and `fences` not rendering the text again (a `fences` spy is not called a second time); 5,000 nested quotes, a list nested 3,000 deep and 5,000 nested emphasis marks each rendered as the raw text in a `pre`, without throwing and with a sibling element still mounted, and `renderToString` of each not throwing, while 10 nested quotes render as quotes; and no accessibility violation for a document that uses every element, nor for one `Markdown` with two fences and two tables.
- AC-11 (FR-12): the same file shows a plain fence as a `CodeBlock` with its language; a fence whose language is in `fences` rendered by that function with `code` (no trailing newline), `language` and `meta`; a language differing only in case not matched; and a `'*'` key rendering every block no other key names (a fence with another language, and one with none), while a named key still takes its own.
- AC-12 (FR-7, FR-8): after `pnpm exec turbo run build --filter=docs-site`, the built CSS contains `list-decimal` (`grep -l "list-decimal" apps/docs-site/out/_next/static/chunks/*.css` prints a file); with the Markdown `@import` line removed from `apps/docs-site/app/globals.css` for one build, it prints nothing.
- AC-13 (FR-13): `packages/markdown/src/MarkdownField.test.tsx` shows a tab list with "Write" and "Preview", each tab and the Preview panel with the class `focus-visible:outline-hidden`; the textarea named by a `Field`'s label and described by its hint and error; Preview rendering the text and the textarea still in the form (a `FormData` of the form holds its value) and hidden; "Nothing to preview yet." for blank text; an uncontrolled field previewing what was typed, and what a form `reset` restored; `onValueChange` called with the text; an `invalid` event showing Write; the tab list named by the field's label and "write or preview"; `renderPreview` used when given; Preview of text nested 5,000 deep showing it as raw text with the textarea's value kept; and no accessibility violation in either mode.
- AC-14 (FR-14): `packages/boards/src/move.test.ts` covers, as tables: moving within a list to each end and the middle; `afterId` and `beforeId` at the top, the end and between; moving a card to the top of another column, into an empty one, and to an exact index; a place that does not change reported as no move; and the possible menu moves for the first, the last and an only item, and with a closed column. `packages/boards/src/feedback.test.ts` covers, as tables, every branch of `reported`, `refused`, `expired` and `dataChanged`: a move counted as made at its index and between its neighbours; two pending moves where a change that shows only the first gives no "not moved" for the second; a second report of one item replacing the first; a refusal and an expiry each giving "not moved" at once; a put-back; and the state passed in left unchanged.
- AC-15 (FR-15): `packages/boards/src/SortableList.test.tsx` shows a list of rows in order with one handle each, named "Move {label}", with `aria-haspopup="menu"`; a click, Enter, Space and ArrowDown each opening a menu named "Move {label}" (a keyboard open with focus on its first enabled item); "Move up" disabled on the first row; each of the four moves calling `onReorder` once with the order and the move; Escape and a click outside calling nothing; no menu in the page until one is opened; `readOnly` with no handle; `empty` shown for no items; and no accessibility violation with the menu closed and open.
- AC-16 (FR-15, FR-7): the same file, driving the real `DndContext` with pointer events on stubbed rectangles, shows a drag of B onto D calling `onReorder` once with `['A','C','D','B','E']` and the matching move; a click straight after the drop not opening the menu; a press and release without movement, then a click, opening it; a re-render with an equal copy of the items during a drag keeping the drag; and a drop with the pointer outside the list calling nothing. After the docs build, the built CSS contains `data-dragging` (`grep -l "data-dragging" apps/docs-site/out/_next/static/chunks/*.css` prints a file).
- AC-17 (FR-16): `packages/boards/src/SortableList.test.tsx` shows, with fake timers: nothing announced when a move is reported; "Moved B to position 3 of 5." once the parent renders the new order, and focus on B's handle after a menu move; "B was not moved. It is at position 2 of 5." at once when `onReorder` returns `false` (after a drag, with B shown second again at once), and again, with the region empty in between, for a second refusal of B in a row; the same sentence when the parent renders a change that leaves B in place; "B was put back at position 2 of 5." when a later render returns it; "B was not moved. It is at position 2 of 5." when the parent has not answered after 10 seconds (after a drag, with B shown at its dropped place until then and second again after), and nothing more when it then answers at 11 seconds; with a parent that applies each move 800ms after `onReorder`, two drags inside that time: the second `onReorder` holds the first move, both moves are announced "Moved…", and nothing is announced as "not moved"; with a parent that applies each move 800ms after `onReorder` and refuses every move of E, a drag of B and then a drag of E inside that time: after E's refusal B stays at its dropped place, and the next drag's `onReorder` still holds B's move; `onAnnounce` called once with each sentence the region is given, and never with an empty one; and the region empty on the first render.
- AC-18 (FR-17): `packages/boards/src/Board.test.tsx` shows a `section` named by `aria-label`; each column's heading at `columnHeadingAs` and its list named by it; `header`, `lead`, `footer` and `empty`; the handle where `renderCard` put it; "Move to the top of" listing the other open columns and not a closed one, each item named "Move to the top of {column}"; that move, and a pointer drag to another column and into an empty one, each calling `onMove` once with the full move; a closed column never the target of a drag, and a card dragged out of it able to return; a drop with the pointer outside the board calling nothing; the announcements of AC-17 with the column's title, including a refusal through `onMove` returning `false` and a move not answered in 10 seconds; with a parent that applies each move 800ms late, two drags inside that time, the first card staying in its new column during the second drag, the second `onMove` placed after the first card, both announced "Moved…" and nothing "not moved"; with a parent that applies each move 800ms late and refuses every move of T3, a drag of T1 and then a drag of T3 inside that time: after T3's refusal T1 stays in its new column, and the next drag's `onMove` is still placed after T1; `onAnnounce` called with each sentence announced; focus on the card's handle in its new column after a menu move; a re-render with equal columns during a drag keeping it; `readOnly`; and no accessibility violation.
- AC-19 (FR-18): `SortableList.test.tsx` and `Board.test.tsx` show "Move to…" opening a dialog named "Move {label}"; a typed position outside 1 to the number of places clamped into that range (a typed `9` of 5 places shows 5 and moves the item last; a typed `0` shows 1); on a board, the column field listing only columns the card may go to, and the position's range following the chosen column; "Move" calling the callback once with the move and closing; "Cancel" and Escape calling nothing; focus on the handle afterwards; the "Move" and "Cancel" buttons, and on a board the combobox "Column", with the class `focus-visible:outline-hidden`; and no accessibility violation with the dialog open.
- AC-20 (FR-19): the tests show Escape during a drag calling no callback and not calling the `onOpenChange` of a `Drawer` around the list; no element with the text "draggable item" or "press the space bar" announced or referenced; `transition` absent from a row's style when `prefers-reduced-motion` matches; the menu's `data-theme` equal to that of a scope around the list; and `data-dragging="true"` on the dragged row during a drag.
- AC-21 (FR-20): `packages/markdown/src/mermaid/MermaidDiagram.test.tsx`, with `mermaid` mocked, shows `parse`, then `initialize`, then `render` called once per diagram, with no `await` between `initialize` and `render`, and never two diagrams at once; hex colours read from the diagram's own element passed as `themeVariables`; a new render after a `data-theme` attribute changes when the colours differ, and none when they are the same; `layout` passed; no import of `mermaid` before mount. `grep -c "mermaid" packages/markdown/dist/index.js` prints 0 after a build, and `packages/markdown/package.json` lists `mermaid` under `peerDependencies` and as optional under `peerDependenciesMeta`.
- AC-22 (FR-22, FR-23): the same file shows a region with role `img` named "Diagram" by default, by `label`, and by the SVG's `<title>` when it has one, and described by its `<desc>`; a skeleton before the first render; the "Show source" disclosure holding the source; the three failure messages, each from its own cause (the import rejecting, `parse` returning false, `render` rejecting), each with the source shown and a status role; `onError` called once with each failure's reason (and the parser's first line for `'parse'`); a load that never settles failing as "could not be loaded" after 20 seconds of fake time; `withTimeout` rejecting after its limit and leaving no timer; and `mermaidFence` rendering a `MermaidDiagram` for a `mermaid` fence inside `Markdown`.
- AC-23 (FR-21): the same file shows the `initialize` argument holding `securityLevel: 'strict'`, `suppressErrorRendering: true`, `theme: 'base'`, `look: 'classic'`, every key of the written `secure` list, every top-level key of the mocked `mermaid.mermaidAPI.defaultConfig` (among them `sankey`, `journey` and `c4`) in `secure` as well, and the `dompurifyConfig` (its `FORBID_TAGS` holding `details` and `summary` among the rest); a chart with an image shape, and a state diagram whose `classDef` holds `url(…)`, each not rendered, with its message, and rendered with `allowImages`; the host of the drawn SVG `inert`; `id` and `name` gone from label HTML; and `bindFunctions` never called. `packages/markdown/src/mermaid/sanitize-svg.test.ts` shows, for an SVG string holding each of them, none left: a `script`, an `onclick` attribute, an `a` with `href` (its text kept), an `image` and an `img` with an `https` source, an `https` `srcset`, a `form` with an `https` `action` holding an `input` and a `button`, a `video` with an `https` `poster`, an `input type="image"`, an `feImage` with an `https` `href`, a `background` attribute, a `tabindex`, a `details` holding a `summary` (its text kept), a `style` attribute and a `<style>` rule with `url(https://…)` and with `image-set("#a" 1x, "https://evil.example/x.png" 2x)`, a `javascript:` URL, an `iframe`; and a plain diagram's shapes, text, `<style>` and `<title>` kept, with `url(#…)` references. The same file shows `cleanCss` removing every `image()`, `image-set()`, `-webkit-image-set()` and `cross-fade()` call whatever its arguments, and every `url()` except one whose one argument is a `#` reference, which it keeps (`fill: url(#arrow)`). `packages/markdown/src/mermaid/secure-config.test.ts`, with the installed Mermaid not mocked, shows `mermaid.mermaidAPI.defaultConfig` holding more than 20 top-level keys, among them `securityLevel`, `themeCSS` and `sankey`, and every one of them in the `secure` list `buildConfig` returns; `packages/markdown/package.json` declares the peer as `^12.4.1`. And, in the executing session's browser check against the real Mermaid (Verification), the attack list (T13's `untrusted` example, which includes a per-diagram setting, sankey's `linkColor`, set from front matter) draws with no request to another host and no script run.
- AC-24 (FR-25): after the docs build, each of the eight pages exists under `apps/docs-site/out/`, none holds "Unknown example", none of the eight holds "No props metadata", the navigation file holds one entry for each, and the installation page holds "Optional packages" and no longer "Nothing extra to configure".
- AC-25 (FR-24): `pnpm exec turbo run test typecheck lint --filter=branded-fixture` passes; its test compiles `app.css` with `@tailwindcss/postcss` and finds `list-decimal` and `data-dragging` in the output, and with the two `@import` lines removed from the compiled text finds neither.
- AC-26 (SC-8): `pnpm test`, `pnpm typecheck`, `pnpm lint`, `pnpm build` and `pnpm format:check` pass; `pnpm changeset status` lists patch bumps only; `git diff a4f4cb8 -- '*.test.ts' '*.test.tsx' | grep '^-[^-]'` prints nothing and `git diff --numstat a4f4cb8 -- '*.test.ts' '*.test.tsx' | awk '$2 != 0'` prints nothing: the existing test files a card names as modified (`Field.test.tsx`, `TextLink.test.tsx`, `fixture.test.ts`) only gain lines.

### Non-functional targets

- On a board of 6 columns of 200 cards in the docs demo, a keystroke in a text field on the same page costs under 1ms of script from the board, and a 300px drag keeps frames under 100ms apart. From: F-37 (0ms and a longest gap of 67ms measured with the chosen mechanism in the experiment); checked by hand in the browser check.
- `@ship-it-ui/markdown`'s main entry holds no Mermaid code (AC-21), and `@ship-it-ui/ui` gains no dependency (`git diff a4f4cb8 -- packages/ui/package.json` shows no added dependency).

### Interfaces and data shapes

```ts
// @ship-it-ui/ui
interface StatusRegionProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'role'> {
  message: string;
}
function useFieldLabelId(): string | undefined;
interface CopyButtonProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'value' | 'onCopy' | 'onError'
> {
  value: string | (() => string);
  copyLabel?: string; // 'Copy'
  copiedLabel?: string; // 'Copied'
  failedLabel?: string; // 'Copy failed'
  resetAfter?: number; // 2000
  size?: 'sm' | 'md' | 'lg'; // 'sm'
  variant?: 'ghost' | 'secondary' | 'outline'; // 'ghost'
  onCopy?: (value: string) => void;
  onError?: (error: unknown) => void;
}
interface CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  code: string;
  language?: string;
  title?: ReactNode;
  copyable?: boolean; // true
  wrap?: boolean; // false
  maxHeight?: number | string;
  codeLabel?: string; // 'Code'
  copyLabel?: string;
  copiedLabel?: string;
  failedLabel?: string;
}

// @ship-it-ui/boards
interface SortableMove {
  id: string;
  from: number;
  to: number;
  /** The item it now follows, or null at the top. */
  afterId: string | null;
  /** The item that now follows it, or null at the end. */
  beforeId: string | null;
}
interface SortableListProps<T> extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  items: readonly T[];
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  renderItem: (item: T, state: { index: number; dragging: boolean }) => ReactNode;
  /** Return `false` to refuse the move: it is announced as not moved at once. */
  onReorder: (ids: string[], move: SortableMove) => void | false;
  /** Called with each sentence the list announces, for a visible status or a toast. */
  onAnnounce?: (message: string) => void;
  readOnly?: boolean;
  empty?: ReactNode;
  itemClassName?: string;
  labels?: Partial<SortableLabels>;
}
interface BoardColumn<T> {
  id: string;
  title: string;
  items: readonly T[];
  header?: ReactNode;
  lead?: ReactNode;
  footer?: ReactNode;
  empty?: ReactNode;
  acceptsDrop?: boolean; // true
}
interface BoardMove {
  id: string;
  fromColumn: string;
  toColumn: string;
  index: number;
  afterId: string | null;
  beforeId: string | null;
}
interface BoardProps<T> extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  columns: readonly BoardColumn<T>[];
  getId: (item: T) => string;
  getLabel: (item: T) => string;
  renderCard: (item: T, state: { handle: ReactNode; dragging: boolean }) => ReactNode;
  /** Return `false` to refuse the move: it is announced as not moved at once. */
  onMove: (move: BoardMove) => void | false;
  /** Called with each sentence the board announces, for a visible status or a toast. */
  onAnnounce?: (message: string) => void;
  'aria-label': string;
  columnHeadingAs?: HeadingLevel; // 'h3'
  readOnly?: boolean;
  labels?: Partial<SortableLabels>;
}

// @ship-it-ui/markdown
interface FenceProps {
  code: string;
  language: string;
  meta: string | undefined;
}
type FenceRenderer = (props: FenceProps) => ReactNode;
interface MarkdownProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children'> {
  children: string;
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6; // 2
  size?: 'sm' | 'md'; // 'md'
  images?: boolean | ((src: string) => boolean); // true
  transformUrl?: (url: string, kind: 'link' | 'image') => string | null | undefined;
  /** By a fence's first word; the key '*' renders every block no other key names. */
  fences?: Record<string, FenceRenderer>;
  labels?: Partial<MarkdownLabels>;
}
interface MarkdownFieldProps extends Omit<TextareaProps, 'value' | 'defaultValue'> {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  renderPreview?: (value: string) => ReactNode;
  labels?: Partial<MarkdownFieldLabels>;
}

// @ship-it-ui/markdown/mermaid
interface MermaidDiagramProps extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'onError'> {
  chart: string;
  label?: string;
  layout?: 'dagre' | 'elk'; // 'dagre'
  allowImages?: boolean; // false
  /** Called once for each failure, with its reason; not a security setting. */
  onError?: (reason: 'blocked' | 'load' | 'parse' | 'draw', detail?: string) => void;
  labels?: Partial<MermaidDiagramLabels>;
}
declare const mermaidFence: FenceRenderer;
```

Default labels (each replaceable through `labels`, or the named prop):

| Where               | Text                                                                                                                                                                                                                                                                                                                                                            |
| ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `CopyButton`        | "Copy" · "Copied" · "Copy failed"                                                                                                                                                                                                                                                                                                                               |
| `CodeBlock`         | "Code" (the scroll area, when there is no `title`)                                                                                                                                                                                                                                                                                                              |
| Handle and menu     | "Move {label}" · "Move up" · "Move down" · "Move to top" · "Move to bottom" · "Move to the top of" (group label, followed by column titles) · "Move to the top of {column}" (each column item's name) · "Move to…"                                                                                                                                              |
| Dialog              | "Move {label}" (title) · "Column" · "Position" · "1 to {max}" (the position's hint) · "Move" · "Cancel"                                                                                                                                                                                                                                                         |
| List announcements  | "Moved {label} to position {n} of {total}." · "{label} was not moved. It is at position {n} of {total}." · "{label} was put back at position {n} of {total}."                                                                                                                                                                                                   |
| Board announcements | "Moved {label} to {column}, position {n} of {total}." · "{label} was not moved. It is in {column}, position {n} of {total}." · "{label} was put back in {column}, position {n} of {total}."                                                                                                                                                                     |
| `Markdown`          | "Table" · "Code" (scroll areas) · "Footnotes" · "Back to reference" · "opens in a new tab" · "Image" (an image with no alt text, drawn as a link) · "Done" · "Not done" (a task item's box)                                                                                                                                                                     |
| `MarkdownField`     | "Write" · "Preview" · "write or preview" (names the tab list, after the field's label when there is one) · "Nothing to preview yet."                                                                                                                                                                                                                            |
| `MermaidDiagram`    | "Diagram" · "Reading your world." (the skeleton, the voice guide's loading line) · "Show source" · "This diagram could not be loaded, so its source is shown." · "This diagram did not parse: {first line}" · "This diagram could not be drawn, so its source is shown." · "This diagram asks for an image, which is not allowed here, so its source is shown." |

### Edge cases

| Case                                                                                               | Expected                                                                                                                                                                                                                                                                                                                                           | Covered by                       |
| -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| An empty list; an empty column                                                                     | The list shows `empty`; the column's list still fills the column and takes a drop                                                                                                                                                                                                                                                                  | AC-15, AC-18                     |
| One item only                                                                                      | Every menu move is disabled; "Move to…" offers position 1 only                                                                                                                                                                                                                                                                                     | AC-14, AC-19                     |
| A list of 200 items; a board of 1,200 cards                                                        | Works; one menu in the page at most                                                                                                                                                                                                                                                                                                                | AC-15, the non-functional target |
| The same data rendered again during a drag                                                         | The drag continues                                                                                                                                                                                                                                                                                                                                 | AC-16, AC-18                     |
| Different data rendered during a drag (another user moved a card)                                  | The board shows the new data when the drag ends; the drop reports its place against the data it was given last                                                                                                                                                                                                                                     | T11's card; noted as OQ-4        |
| The caller refuses a move; never answers it; applies it late; puts it back                         | "Was not moved" at once (callback returns `false`) · "was not moved" at 10 seconds, the dropped item shown back · announced when applied · "was put back"                                                                                                                                                                                          | AC-17, AC-18                     |
| Two moves in quick succession, before the caller applies the first                                 | Each is computed against the order on screen and pending on its own; each is announced when the data shows it; the second is not called "not moved" while the first is pending; a second drag that is refused puts back only that drop, and the first stays where it was dropped                                                                   | AC-14, AC-17, AC-18              |
| A drag ends where it started; Escape; a drop with the pointer outside the list or the board        | No callback                                                                                                                                                                                                                                                                                                                                        | AC-16, AC-18, AC-20              |
| A `Drawer` or `Dialog` around the list                                                             | Escape during a drag cancels the drag only                                                                                                                                                                                                                                                                                                         | AC-20                            |
| An item's id is not unique, or changes while it is dragged                                         | Not supported; the docs say ids must be unique and stable                                                                                                                                                                                                                                                                                          | T10's docs                       |
| Right-to-left text                                                                                 | Logical spacing throughout; `dir="auto"` on Markdown blocks                                                                                                                                                                                                                                                                                        | AC-10                            |
| Markdown: malformed text (an unclosed fence, a broken table)                                       | Rendered as the parser reads it; never an error                                                                                                                                                                                                                                                                                                    | AC-7, AC-11                      |
| Markdown: text nested very deeply (5,000 `>`, a list 3,000 deep)                                   | Shown as its raw text in a `pre`, on the client and the server; never an error; the page stays mounted                                                                                                                                                                                                                                             | AC-10, AC-13                     |
| Markdown: very long text                                                                           | Parsed once per change of text (memo)                                                                                                                                                                                                                                                                                                              | AC-10                            |
| Markdown: text with raw HTML such as `<details>`                                                   | Shown as text; the docs say so                                                                                                                                                                                                                                                                                                                     | AC-8                             |
| Markdown from others with internal links, in an app whose router link prefetches on view (Next.js) | Rendered by the app's router link; the docs show a nested `LinkProvider` whose adapter passes `prefetch={false}`, so nothing the text names is fetched until followed                                                                                                                                                                              | AC-9, T7's docs                  |
| Markdown from tools or from other people with images in it                                         | Loaded by default, lazily and with no referrer; with `images={false}` each is a link named by its alt text; with `images={isInternalHref}` only the app's own are loaded, and `//host` and `/\host` addresses are links. The docs recommend one of the two for such text. A Mermaid diagram's image shape stays refused either way (`allowImages`) | AC-8, T7's docs                  |
| Two `Markdown`s with footnotes on one page                                                         | No duplicate ids                                                                                                                                                                                                                                                                                                                                   | AC-10                            |
| The clipboard is missing or refuses                                                                | "Copy failed" announced; `onError` called                                                                                                                                                                                                                                                                                                          | AC-4                             |
| `MarkdownField` submitted while Preview is shown                                                   | Its value is in the form                                                                                                                                                                                                                                                                                                                           | AC-13                            |
| A diagram whose text is empty, does not parse, or cannot be drawn                                  | Empty: nothing drawn, no error; else the matching message and the source, and `onError` called with the reason                                                                                                                                                                                                                                     | AC-22                            |
| Mermaid's chunk or the page's fonts stall instead of failing                                       | After 20 seconds the load counts as failed ("could not be loaded", the source shown); the fonts wait ends after 3 seconds; the queue moves on                                                                                                                                                                                                      | AC-22                            |
| `mermaid` is not installed                                                                         | The subpath cannot be built into the consumer's app; the docs say to install it. The main entry is unaffected                                                                                                                                                                                                                                      | AC-21                            |
| Several diagrams, and a theme change                                                               | Drawn one at a time; each redrawn only if its own colours changed                                                                                                                                                                                                                                                                                  | AC-21                            |
| A diagram is unmounted, or its text changes, while it waits in the queue                           | Its turn is skipped; nothing is written to a removed element                                                                                                                                                                                                                                                                                       | AC-21                            |
| Server rendering                                                                                   | Every component renders on the server; the diagram renders its skeleton and draws after mount                                                                                                                                                                                                                                                      | AC-1, AC-22                      |
| Another caller of `mermaid.initialize`, `run` or `render` in the same app                          | The copy put in the page is still cleaned; a request Mermaid makes while it draws is stopped only by the settings, the check before drawing and a CSP, not by that cleaning; colours may be wrong. The docs and README say the subpath owns Mermaid's settings and that an app showing others' diagrams must not use Mermaid anywhere else         | AC-21, AC-23, README             |

## Verification

- **Setup:** Node 24 (`.nvmrc`) and pnpm 9.12.0; `pnpm install --frozen-lockfile`.
- **Commands:** build `pnpm build` · test `pnpm test` (one package: `pnpm exec turbo run test --filter=<name>`) · typecheck `pnpm typecheck` · lint `pnpm lint` · format `pnpm format:check` — defined in `package.json` and `turbo.json`, run by `.github/workflows/ci.yml`
- **Baseline:** F-21.
- **Final check:**
  - The criteria and their checks: the list by AC-14 to AC-17, AC-19 and AC-20; the board by AC-14 and AC-17 to AC-20; Markdown by AC-7 to AC-12; the field by AC-13; the two `ui` components by AC-4 and AC-5; Mermaid by AC-21 to AC-23; the packages and their docs by AC-3, AC-6, AC-12, AC-16, AC-24 and AC-25; nothing else changed by AC-1, AC-2 and AC-26.
  - The executing session builds the docs site, serves `apps/docs-site/out` (`python3 -m http.server 4173 --bind 127.0.0.1`) and checks in a browser:
    - `/patterns/sortable-list/`: dragging a handle with the mouse reorders, and no menu opens; a click on the handle opens the menu, and each move works; Tab, Enter and the arrow keys do the same from the keyboard, with focus back on the moved row's handle; "Move to…" opens the dialog and moves to the position typed; with touch emulation, a tap opens the menu, a drag on the handle moves the row without scrolling the page, and a swipe on the row's text scrolls.
    - `/patterns/board/`: a card dragged within a column, to another column and into the empty column lands where it was dropped; the closed column takes none; the menu's column items and the dialog do the same without dragging, and focus follows the card; the menu inside the dark example is dark; in a window 375px wide the columns scroll sideways and a drag still works; the example that refuses a move shows the card back in place; Escape during a drag inside the example's `Drawer` leaves the drawer open.
    - The large board example (6 columns of 200 cards): typing in the text field above it does not lag, and a drag stays smooth (the non-functional target).
    - `/patterns/markdown/`: every element is styled, in both themes; the image in the default example loads, and in the `images={false}` copy of the images example it is a link to the image; the table scrolls inside its scroll area at 375px and takes keyboard focus; links to another site open in a new tab; the two documents with footnotes each jump within themselves.
    - `/patterns/markdown-field/`: Write and Preview switch by mouse and keyboard; the text survives the switch; submitting the example form while Preview is shown posts the text; a required, empty field submitted from Preview shows Write and the browser's message.
    - `/components/copy-button/` and `/components/code-block/`: copying works and shows the check; a long line scrolls inside the block, and the copy button stays put; on `/components/code-block/`, the named scroll area (`role="group"`) is the element that scrolls and takes Tab focus, and the `pre` inside it neither scrolls nor is a tab stop.
    - `/patterns/mermaid-diagram/`: a flowchart, a sequence diagram and an entity diagram draw in the page's colours; the same diagram inside the dark scope draws in dark colours; switching the theme redraws them; a wide diagram scrolls and is not shrunk; the diagram with `accTitle` is named by it; the broken diagram shows the parse message and its source; with the network tab open, the "Text you do not trust" example sends no request to another host, `window.__mermaidProbe` stays unset, and none of its diagrams holds a `form`, `input`, `button`, `video`, `details` or `summary` element.
    - In forced colours (emulated): the handle, the highlighted menu item (by keyboard and by pointer), the Write and Preview tabs, the Preview panel, the copy button, the move dialog's "Move" and "Cancel" buttons, and the board dialog's "Column" field show focus, and a dragged row shows its outline. The "Column" field's options show no highlight there: a known gap in `ui`, outside this plan (OQ-11); note it, do not fail the check on it.
  - Three independent reviewers read the whole change (code and fit; tests, by breaking the code; accessibility, security and docs in a real browser), as in the earlier plans. The security reviewer repeats the Mermaid attack list against the built docs.
  - Still for the maintainer: how a screen reader announces a move, a put-back, "Copied", the Write and Preview tabs and a diagram's name; a real phone or tablet for touch dragging; that the npm token may create the two new packages (A-1), confirmed in npm's token settings before the merge; CI on the pull request. Do not test A-1 with a snapshot release (the `release: snapshot` label): it would be the first publish of each new name, npm gives a package's first version the `latest` tag whatever `--tag` says, so `pnpm add @ship-it-ui/markdown` would install a `0.0.0-pr-…` build pinned to a snapshot `ui` until the real release; if a snapshot is used anyway, accept that until 0.0.1 is published.
  - Before any push: `git log -p origin/next-release..HEAD | grep -i -c -f .private/private-names.txt` → prints 0.

## Tasks

### Conventions for every task

- Five cards (T7, T10, T11, T13 and T15) are too long to sit in this plan in full: a note has a size limit. Each keeps its Files, Covers and Verify here, and its full instructions in `docs/agent/plans-reference/boards-and-markdown-packages/T<number>.md`, a file in the repository at your start commit. If your card points at one, read all of it first: it is part of your card.
- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root.
- Tests need built packages. `pnpm exec turbo run test --filter=<name>` builds them first. Before running `vitest` directly in a fresh checkout, run `pnpm exec turbo run build --filter=<package>^...` (for example `--filter=@ship-it-ui/markdown^...`).
- This repository is public. Do not name any consumer or product outside this repository in code, comments, tests, docs, changesets or commit messages. Say "a branded consumer".
- Commit messages follow the existing style, `type(scope): summary` (for example `feat(boards): ...`, `feat(ui): ...`, `docs: ...`), and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- A task that changes what a published package offers adds its own new file under `.changeset/`, named in its card, listing each changed package as `patch`. Never `minor` or `major`. The text says what a consumer can now do. Do not edit another task's changeset.
- Only T1, T13 and T14 change a `package.json` or `pnpm-lock.yaml`. Every other task adds no dependency. A package imports only what its own `package.json` declares; from `@ship-it-ui/ui` and `@ship-it-ui/icons` import only from the package name (`import { cn, Button } from '@ship-it-ui/ui'`), never from a path inside them.
- Remove or rename no export, prop or prop value. Every new prop is optional unless the card says otherwise. Give each new prop a JSDoc comment: the docs site builds its props tables from them.
- Components: `'use client';` on the first line of a file that uses a hook, a context or an event handler; `forwardRef` on every new component that renders one element a ref can point at (a generic component is a plain function that takes `ref` as a prop, as `packages/ui/src/patterns/DataTable/DataTable.tsx` does near line 323); a `displayName`; `className` merged with `cn`; semantic token classes only (no hex or `oklch()` literals in class names). A prop name that collides with an HTML attribute (`title`) is removed from the extended type with `Omit` first.
- Text sizes are type-scale utilities (`text-eyebrow` 10px, `text-mono` 11px for monospace, `text-caption` 11px, `text-body-sm` 12px, `text-body` 13px, `text-title-sm` 14px, `text-title` 16px, `text-h4` 18px, `text-h3` 22px), never a pixel size such as `text-[12px]`. Size a glyph with `IconGlyph`'s `size` prop. Words in a status colour use the `-text` role (`text-err-text`, `text-accent-text`); borders and rings use the base role (`border-err`). Radii are `rounded-xs`, `rounded-md` and the other named steps, never a literal.
- Never infer a pixel size from a class name: the numeric spacing steps 5, 6 and 8 are 22, 28 and 40px here. Steps 1 to 4 are 4, 8, 12 and 16px. For any other fixed size use a bracket value such as `gap-[24px]`. Use logical properties (`ms-`, `me-`, `ps-`, `pe-`, `start-`, `end-`, `border-s`, `text-start`), never `ml-`, `pr-`, `left-` and the like.
- Every link is a `TextLink` or an `Anchor` from `@ship-it-ui/ui`, never a raw `<a`. A visible title is rendered with `Heading` from `@ship-it-ui/ui`.
- In `packages/boards/src` and `packages/markdown/src`, three guard tests (`no-raw-anchor.test.ts`, `font-size-literals.test.ts`, `status-text.test.ts`, copied in by T1 with empty allow-lists) enforce the link, type-size and status-colour rules above. If one fails on your code, change your code; do not add an allow-list entry or edit the test.
- A control with `outline-none` and a `focus-visible:ring-*` focus ring also takes `focus-visible:outline-hidden`, so it shows focus in forced colours ([a-shadow-focus-ring-vanishes-in-forced-colours](../scars/a-shadow-focus-ring-vanishes-in-forced-colours.md)). `Button`, `IconButton`, `Tab`, `TabsContent`, `MenuItem` and `Select` (its trigger, which takes the convenience `Select`'s `className`) from `@ship-it-ui/ui` lack it today: when your card renders one, pass the class your card names through its `className` (it is merged with `cn`), test that the rendered element has it, and do not edit the `ui` component.
- Text for a screen reader that changes after the page loads goes through `StatusRegion` from `@ship-it-ui/ui`. Never fill a status region as it mounts ([a-live-region-filled-as-it-mounts-is-not-announced](../scars/a-live-region-filled-as-it-mounts-is-not-announced.md)).
- A default label has a prop to replace it. Use the wording in the plan's labels table exactly; your card repeats what you need.
- No `dangerouslySetInnerHTML`, `innerHTML`, `outerHTML` or `insertAdjacentHTML` anywhere, tests included. Markup that must be written into the page (T13's cleaned SVG) is written as DOM nodes, never parsed from a string.
- Tests use vitest with explicit imports (`import { describe, expect, it, vi } from 'vitest'`), React Testing Library and `userEvent`, and `vitest-axe` (`import { axe } from 'vitest-axe'`, then `expect(await axe(container)).toHaveNoViolations()`). A card that drives a pointer drag says to use `fireEvent` for it. Write the new tests first, run them against the unchanged code, and record in your report that they fail. Then implement.
- Failing on an import does not show that a test can fail once the module exists. For each behaviour you add, break the code for one run after it passes, see the test fail, restore the code, and list in your report what you broke.
- Assert what an element is called with `toHaveAccessibleName` or `getByRole(role, { name })`. A test that something is absent must be paired with one that shows it present under the other condition, so that it can fail.
- While a portalled menu, dialog or listbox is open, check it with `expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations()`, as `packages/ui/src/components/Select/Select.test.tsx` does near line 202.
- A docs example is a file under `apps/docs-site/examples/<name>/` that default-exports a component named `Example`; a file that uses a hook or an event handler starts with `'use client';`. A page shows it with `<LivePreview example="<name>/<file>" />` and a props table with `<PropsTable component="<DisplayName>" />`, and ends with `<EditOnGithub source="<the page's path>" />`. Copy the shape of `apps/docs-site/app/(docs)/components/kbd/page.mdx`. An example imports only what exists at your task's start commit or what your own task builds. Do not edit `apps/docs-site/content/navigation.ts`: T15 adds every entry, and a page builds without one.
- The docs site reads `@ship-it-ui/boards` and `@ship-it-ui/markdown` from their built output, and its stylesheet takes their classes from there too. Build through turbo (`pnpm exec turbo run build --filter=docs-site`), which builds them first.
- Format what you touch: `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it; do not edit it. If your card tells you to keep an existing test unedited and it pins a behaviour the card changes, stop and report that test.
- Do not edit `docs/agent/MANIFEST.md`, anything under `.private/`, or files outside your card. Never run `git add -A` or `git add .`. Never run `git stash`: to set a change aside, write it to a patch file outside the repository (`git diff -- <files> > "$TMPDIR/<task>.patch"`, `git checkout -- <files>`, and later `git apply`).

### T1 — The two packages, empty, and wired into the workspace

- **Depends on:** none
- **Covers:** FR-7, AC-3
- **Files:** `packages/boards/package.json` (new), `packages/boards/tsconfig.json` (new), `packages/boards/tsconfig.build.json` (new), `packages/boards/tsup.config.ts` (new), `packages/boards/vitest.config.ts` (new), `packages/boards/tailwind.css` (new), `packages/boards/README.md` (new), `packages/boards/src/index.ts` (new), `packages/boards/src/test/setup.ts` (new), `packages/boards/src/test/vitest-axe.d.ts` (new), `packages/boards/src/no-raw-anchor.test.ts` (new), `packages/boards/src/font-size-literals.test.ts` (new), `packages/boards/src/status-text.test.ts` (new), `packages/markdown/package.json` (new), `packages/markdown/tsconfig.json` (new), `packages/markdown/tsconfig.build.json` (new), `packages/markdown/tsup.config.ts` (new), `packages/markdown/vitest.config.ts` (new), `packages/markdown/tailwind.css` (new), `packages/markdown/README.md` (new), `packages/markdown/src/index.ts` (new), `packages/markdown/src/test/setup.ts` (new), `packages/markdown/src/test/vitest-axe.d.ts` (new), `packages/markdown/src/no-raw-anchor.test.ts` (new), `packages/markdown/src/font-size-literals.test.ts` (new), `packages/markdown/src/status-text.test.ts` (new), `packages/ui/src/index.ts` (modify), `packages/ui/src/components/CodeBlock/index.ts` (new), `packages/ui/src/components/CopyButton/index.ts` (new), `packages/ui/src/components/StatusRegion/index.ts` (new), `apps/docs-site/package.json` (modify), `apps/docs-site/scripts/build-docgen.ts` (modify), `apps/docs-site/app/globals.css` (modify), `.github/workflows/pages.yml` (modify), `.github/workflows/ci.yml` (modify), `pnpm-lock.yaml` (modify), `.changeset/boards-package.md` (new), `.changeset/markdown-package.md` (new)
- **Do:** Create two new optional packages with nothing in them yet, so that later tasks only add source files. Copy `packages/map` file for file (its `package.json`, `tsconfig.json`, `tsconfig.build.json`, `tsup.config.ts`, `vitest.config.ts`, `src/test/setup.ts`, `src/test/vitest-axe.d.ts`) and change what is listed here. Do not copy `CHANGELOG.md`.

  **`packages/boards/package.json`:**
  - `"name": "@ship-it-ui/boards"`, `"version": "0.0.0"`, a one-line `description` ("Boards and sortable lists for the Ship-It design system: move items by dragging or from a menu."), `keywords` `["design-system", "drag-and-drop", "sortable", "board", "shipit"]`, and `repository.directory` `packages/boards`. Keep `homepage`, `bugs`, `author`, `license`, `type`, `main`, `module`, `types`, `publishConfig` and `scripts` as in `packages/map/package.json`.
  - `exports`: the `"."` entry as in map (`types`, `import`, `require`), plus `"./tailwind.css": "./tailwind.css"`.
  - `files`: `["dist", "tailwind.css", "README.md"]`. Add `"sideEffects": false`.
  - `dependencies`: `"@dnd-kit/core": "6.3.1"`, `"@dnd-kit/sortable": "10.0.0"`, `"@dnd-kit/utilities": "3.2.2"` (exact versions, no caret).
  - `peerDependencies`: `@ship-it-ui/icons` and `@ship-it-ui/ui` as `workspace:*`, `react` and `react-dom` as `^19.0.0`. No `maplibre-gl`.
  - `devDependencies`: as map's, without `maplibre-gl`, and with `"@testing-library/user-event"` at the version `packages/ui/package.json` uses.

  **`packages/markdown/package.json`:**
  - `"name": "@ship-it-ui/markdown"`, `"version": "0.0.0"`, `description` ("Markdown for the Ship-It design system: a renderer drawn with the system's tokens and a write and preview field."), `keywords` `["design-system", "markdown", "shipit"]`, `repository.directory` `packages/markdown`.
  - This package is ES modules only. `exports`: `".": { "types": "./dist/index.d.ts", "import": "./dist/index.js", "default": "./dist/index.js" }` and `"./tailwind.css": "./tailwind.css"`. No `require` condition. Keep `main`, `module` and `types` pointing at `./dist/index.js` and `./dist/index.d.ts`.
  - `files` and `sideEffects` as for boards.
  - `dependencies`: `"react-markdown": "^10.1.0"`, `"remark-gfm": "^4.0.1"`.
  - `peerDependencies`: `@ship-it-ui/icons` and `@ship-it-ui/ui` as `workspace:*`, `react` and `react-dom` as `^19.0.0`.
  - `devDependencies`: as for boards.

  **Build and test configs.** In each `tsup.config.ts`, `external` is `[/^react/, /^@ship-it-ui\//]` plus, for boards, `/^@dnd-kit\//`, and for markdown, `/^remark-/`. For markdown, `format` is `['esm']` only. Each `tsconfig.json` keeps its two `references` (`../tokens`, `../ui`). The test setup files are unchanged copies.

  **`tailwind.css`** in each package, exactly:

  ```css
  /*
   * Lets Tailwind see the classes this package uses. Import it from the CSS file
   * where your app sets Tailwind up, after `@ship-it-ui/ui/styles/globals.css`:
   *   @import '@ship-it-ui/<name>/tailwind.css';
   * Do not import it from JavaScript: nothing would be compiled.
   */
  @source './dist/**/*.js';
  ```

  (with the package's own name in the comment).

  **Guard tests.** `packages/shipit/src/` holds three tests that enforce conventions every card follows: `no-raw-anchor.test.ts` (no raw `<a`), `font-size-literals.test.ts` (type-scale sizes only) and `status-text.test.ts` (words in a status colour use the `-text` role). The copies under `packages/ui/src/styles/` scan only `packages/ui/src`, and `packages/map` has none, so nothing would check the new packages. Copy the three files from `packages/shipit/src/` into `packages/boards/src/` and into `packages/markdown/src/`, and change only this in each copy: the allow-lists are empty (`const ALLOWED: … = {};` in `font-size-literals.test.ts`, its comment saying no literal is allowed in this package; `allowList` in `status-text.test.ts` is already empty); a title or comment that names `packages/shipit/src` names the new package's `src`; and the test "finds source files to scan", which expects more than 10 files, expects more than 0, because a new package starts with only `src/index.ts` and its test setup. In `no-raw-anchor.test.ts`, make `sourceFiles` collect non-test `.ts` files as well as `.tsx` (`/\.tsx?$/`, and not `/\.test\.tsx?$/`), so that it finds `src/index.ts` now; a `.ts` file can still call `createElement('a', …)`. From then on, every later card's `turbo run test` runs these checks over the code it adds.

  **Sources.** Each `src/index.ts` is one line, `export {};`, under a comment saying its components are added by later commits. Each `README.md` has the package name as its title, the description, and one line saying the docs site documents it; T15 writes the rest.

  **`ui` folders.** Three components are added to `@ship-it-ui/ui` by later tasks that run side by side. So that none of them edits the package's one index file, create `packages/ui/src/components/CodeBlock/index.ts`, `packages/ui/src/components/CopyButton/index.ts` and `packages/ui/src/components/StatusRegion/index.ts`, each holding `export {};` under a one-line comment, and add `export * from './components/CodeBlock';`, `export * from './components/CopyButton';` and `export * from './components/StatusRegion';` to `packages/ui/src/index.ts`, each in alphabetical place in the "Components — display" group (read the file for the group's exact heading).

  **Docs site.**
  - `apps/docs-site/package.json`: add `"@ship-it-ui/markdown": "workspace:*"` and `"@ship-it-ui/boards": "workspace:*"` to `dependencies`, in alphabetical place.
  - `apps/docs-site/scripts/build-docgen.ts`: add `resolve(REPO_ROOT, 'packages/boards/src')` and `resolve(REPO_ROOT, 'packages/markdown/src')` to the `PACKAGES` array near line 19.
  - `apps/docs-site/app/globals.css`: directly under the `@import '@ship-it-ui/ui/styles/globals.workspace.css';` line (line 12), add `@import '@ship-it-ui/boards/tailwind.css';` and `@import '@ship-it-ui/markdown/tailwind.css';`, with a one-line comment saying the docs take these two packages' classes the way a consumer does. Extend the comment at the top of the file by one sentence saying so.
  - In the same file, the `.docs-prose` rules sit in no cascade layer, so inside a live example they beat the classes of the components this plan adds (a `CodeBlock`'s `pre` would scroll instead of its focusable area, a table header would be forced to the left, a paragraph would gain a margin): the scar [docs-page-styles-and-broken-examples-pass-the-build](../scars/docs-page-styles-and-broken-examples-pass-the-build.md) says to extend the exclusion the link, heading and list rules already have. Add `:not(:where(.docs-preview *))` after the `:where(…)` of each of these rules, exactly as the heading rules have it (for example `.docs-prose :where(p):not(:where(.docs-preview *))`): `p`, `code`, `pre`, `pre code`, `table`, `thead`, `th`, `td`, `tr:last-child td`, `td code, th code`, `blockquote`, `hr` and `img`. Leave the `strong, b` and `em, i` rules as they are: their values match what the components set. In the comment above the rules ("Live examples render inside the article too, so the link, heading and list rules skip anything inside a preview pane …"), say that every rule for an element a component renders skips the preview pane, and that only the `strong` and `em` rules do not. Existing examples that hold a `p`, a `code` or another of these elements lose the docs' styling of it with this change: for example the paragraphs in `apps/docs-site/examples/section-nav/settings-layout.tsx` and `apps/docs-site/examples/section-nav/vertical.tsx` lose the docs' paragraph margin, and the `<code>` in `apps/docs-site/examples/tab-bar/default.tsx` loses the docs' code chrome. That is a docs-only change and is accepted (the plan's Visible changes table lists it): do not edit any example, and name in your report the examples you saw change.

  **Workflows.** In `.github/workflows/pages.yml`, add `- 'packages/boards/**'` and `- 'packages/markdown/**'` to the pull-request `paths` list (near line 24). In `.github/workflows/ci.yml`, add `packages/boards/dist` and `packages/markdown/dist` to the list of build outputs uploaded near line 129, in the same form as the lines already there.

  **Install and changesets.** Run `pnpm install` so the lockfile takes the new packages. Add `.changeset/boards-package.md` (`'@ship-it-ui/boards': patch`: "Initial release of `@ship-it-ui/boards`, an optional package for boards and sortable lists. Its components are described in the entries that follow.") and `.changeset/markdown-package.md` in the same form for `@ship-it-ui/markdown`.

  If the docs build fails on the two `@import` lines or on the ES-module-only package, stop and report what it printed; do not work around it.

- **Verify:** `pnpm install --frozen-lockfile` → passes; `pnpm exec turbo run build typecheck lint test --filter=@ship-it-ui/boards --filter=@ship-it-ui/markdown --filter=@ship-it-ui/ui --filter=docs-site` → all pass; `(cd apps/docs-site && node -e "import('@ship-it-ui/markdown').then(m => console.log('esm', Object.keys(m).length))")` → prints `esm 0`; `(cd apps/docs-site && node -e "console.log('cjs', Object.keys(require('@ship-it-ui/markdown')).length, Object.keys(require('@ship-it-ui/boards')).length)")` → prints `cjs 0 0`; `(cd apps/docs-site && node -e "console.log(require.resolve('@ship-it-ui/markdown/tailwind.css').endsWith('tailwind.css'), require.resolve('@ship-it-ui/boards/tailwind.css').endsWith('tailwind.css'))")` → prints `true true`; `ls packages/boards/src/*.test.ts packages/markdown/src/*.test.ts | wc -l` → prints 6; `grep -c "ALLOWED: Record<string, { literal: string; reason: Reason }\[\]> = {};" packages/boards/src/font-size-literals.test.ts packages/markdown/src/font-size-literals.test.ts` → prints a count of 1 for each file; `grep -c "tailwind.css';" apps/docs-site/app/globals.css` → prints 2; `grep -c -F ':where(pre):not(:where(.docs-preview *))' apps/docs-site/app/globals.css` → prints 1; `grep -c -F ':where(th):not(:where(.docs-preview *))' apps/docs-site/app/globals.css` → prints 1; `grep -c "packages/boards\|packages/markdown" .github/workflows/pages.yml` → prints 2; `pnpm changeset status` → lists `@ship-it-ui/boards` and `@ship-it-ui/markdown`, and no minor or major bump; `grep -c "'@ship-it-ui/boards': patch" .changeset/boards-package.md` → prints 1; `grep -c "'@ship-it-ui/markdown': patch" .changeset/markdown-package.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T2 — A grip glyph

- **Depends on:** none
- **Covers:** FR-6, AC-6
- **Files:** `packages/icons/src/icon-manifest.ts` (modify), `packages/icons/src/icon-data.ts` (modify), `.changeset/icons-grip.md` (new)
- **Do:** The handle that moves an item in the new boards package needs a grip glyph, and the icon set has none. In `packages/icons/src/icon-manifest.ts`, add `grip: ['lucide', 'grip-vertical'],` to `glyphManifest`, on the line after `moreVertical` (near line 81). Regenerate the committed data with `pnpm --filter @ship-it-ui/icons icons:sync`; it reads the installed `@iconify-json/lucide` package and needs no network. Commit both files: the package's drift test fails if the data is not regenerated. Do not edit `icon-data.ts` by hand. Changeset for `@ship-it-ui/icons`: a `grip` glyph, for drag handles.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/icons` → all pass; `grep -c "grip: \['lucide', 'grip-vertical'\]" packages/icons/src/icon-manifest.ts` → prints 1; `grep -c "grip" packages/icons/src/icon-data.ts` → prints 1 or more; `grep -c "'@ship-it-ui/icons': patch" .changeset/icons-grip.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T3 — StatusRegion becomes a public component

- **Depends on:** T1
- **Covers:** FR-1, AC-1
- **Files:** `packages/ui/src/components/StatusRegion/StatusRegion.tsx` (new), `packages/ui/src/components/StatusRegion/StatusRegion.test.tsx` (new), `packages/ui/src/components/StatusRegion/index.ts` (modify), `packages/ui/src/patterns/DataState/DataState.tsx` (modify), `apps/docs-site/app/(docs)/components/status-region/page.mdx` (new), `apps/docs-site/examples/status-region/default.tsx` (new), `.changeset/status-region.md` (new)
- **Do:** `DataState` has a small private component that tells a screen reader about a change without moving focus, and gets one detail right that is easy to get wrong: a status region filled in the same instant it is added to the page is often not announced. Other packages now need the same thing, so it becomes public.

  Read `packages/ui/src/patterns/DataState/DataState.tsx` lines 112 to 138: the comment, `ANNOUNCE_DELAY_MS` and `StatusRegion`. Move them, unchanged in behaviour, to `packages/ui/src/components/StatusRegion/StatusRegion.tsx`:
  - `'use client';`, a `forwardRef<HTMLSpanElement, StatusRegionProps>` with a `displayName`;
  - `StatusRegionProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'role'>` with one required prop, `message: string` (JSDoc: the text to announce; an empty string announces nothing);
  - it renders `<VisuallyHidden ref={ref} role="status" {...props}>{ready ? message : ''}</VisuallyHidden>`, with the same 100ms timer as today. Check that `VisuallyHidden` forwards a ref; if it does not, stop and report.
  - The component's JSDoc says what it is for, that the same text twice in a row is announced once (set an empty message between two identical ones to repeat it), and that it must be in the page before its message changes.

  Replace the content of `packages/ui/src/components/StatusRegion/index.ts` with `export * from './StatusRegion';`. In `DataState.tsx`, delete the private copy and import `StatusRegion` from `'../../components/StatusRegion'`. Do not edit `packages/ui/src/patterns/DataState/DataState.test.tsx`: it must pass as it is.

  **Tests first**, in `StatusRegion.test.tsx`, with fake timers:
  - the region has role `status` and is empty on the first render;
  - `renderToString(<StatusRegion message="Saved" />)` holds no "Saved";
  - after 100ms it holds the message;
  - once ready, a changed message shows in the same render;
  - an empty message leaves it empty;
  - `className` and a `data-` attribute reach the element;
  - no accessibility violation.

  Break the delay for one run (start with `ready` true) and see the first two fail.

  **Docs.** A short page `apps/docs-site/app/(docs)/components/status-region/page.mdx`: what it is for, the 100ms rule in one paragraph, when to use `Alert` or `Toast` instead (something the user must see), one `<LivePreview example="status-region/default" />` (a button that counts and announces "Saved 1 time", "Saved 2 times", with the announced text also shown visibly beside it so a sighted reader sees what is said), and the props table. Changeset for `@ship-it-ui/ui`: `StatusRegion`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `StatusRegion.test.tsx` and `DataState.test.tsx`; `git diff a4f4cb8 --stat -- packages/ui/src/patterns/DataState/DataState.test.tsx` → prints nothing; `grep -c "ANNOUNCE_DELAY_MS" packages/ui/src/patterns/DataState/DataState.tsx` → prints 0; `pnpm exec turbo run build --filter=docs-site` → passes; `grep -c "PropsTable component=\"StatusRegion\"" "apps/docs-site/app/(docs)/components/status-region/page.mdx"` → prints 1; `grep -c "'@ship-it-ui/ui': patch" .changeset/status-region.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T4 — A hook for a field's label id, and two TextLink fixes

- **Depends on:** none
- **Covers:** FR-2, FR-3, AC-2
- **Files:** `packages/ui/src/components/Field/field-context.tsx` (modify), `packages/ui/src/components/Field/index.ts` (modify), `packages/ui/src/components/Field/Field.test.tsx` (modify), `packages/ui/src/components/TextLink/TextLink.tsx` (modify), `packages/ui/src/components/TextLink/TextLink.test.tsx` (modify), `apps/docs-site/app/(docs)/components/field/page.mdx` (modify), `.changeset/field-label-id.md` (new), `.changeset/text-link-forced-colours.md` (new)
- **Do:** Two small, unrelated changes to `@ship-it-ui/ui` that the new Markdown package needs.

  **1. `useFieldLabelId`.** A composite control sometimes has a second element, beside the control itself, that should be named after the field: the Markdown field's "Write / Preview" tab list is one. `useFieldControl` cannot give it the label, because calling it registers a second control with the field, and the field then warns that two controls claim it. Add to `packages/ui/src/components/Field/field-context.tsx`:

  ```ts
  /**
   * The id of the label of the `Field` around the caller, or `undefined` when
   * there is no field or the field has no label. For a part of a composite
   * control that is named after the field without being its control: point its
   * `aria-labelledby` at this id, with the id of its own words after it. It
   * registers nothing with the field; the control itself still binds with
   * `useFieldControl`.
   */
  export function useFieldLabelId(): string | undefined {
    return useContext(FieldContext)?.labelId;
  }
  ```

  Export it from `packages/ui/src/components/Field/index.ts`. Add tests to `Field.test.tsx`: inside a `Field` with a label, a child that calls the hook gets the id of the rendered `label` element; inside a `Field` without a label, and outside any `Field`, it gets `undefined`; and a `Field` holding an `Input` and a second child that calls the hook logs no `console.warn` (spy on it), while a `Field` holding two `Input`s still warns (this second half shows the first can fail). On the Field docs page, add a short section "Naming a second part of a control" before "Props" with a five-line code sample.

  **2. `TextLink`.** In `packages/ui/src/components/TextLink/TextLink.tsx`, the base classes on line 12 hold `outline-none` and a `focus-visible:ring-[3px]` ring, which forced colours drop; add `focus-visible:outline-hidden`. On line 88 the external mark has `ml-[2px]`, a physical margin; change it to `ms-[2px]`. Add tests to `TextLink.test.tsx` that the link has `focus-visible:outline-hidden`, and that the external mark's element has `ms-[2px]` and not `ml-[2px]`.

  **In `Field.test.tsx` and `TextLink.test.tsx`, add lines only.** Editing an existing line counts as removing it, and the last task's whole-branch check fails on any removed line of an existing test file. So add new import lines (for example `import { useFieldLabelId } from './field-context';`, and a second `import { … } from '@testing-library/react';` or `from 'vitest'` line for a name you need) instead of extending existing ones, and put new tests after the existing ones. Two import lines from one module are allowed here: the lint config sets only `import/order` and has no rule against duplicate imports.

  Two changesets for `@ship-it-ui/ui`: `useFieldLabelId`; and the `TextLink` fixes (say what a user sees: a focus outline in forced colours, and the external mark's gap on the correct side in right-to-left text).

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass; `grep -c "useFieldLabelId" packages/ui/src/components/Field/index.ts` → prints 1; `grep -c "ml-\[2px\]" packages/ui/src/components/TextLink/TextLink.tsx` → prints 0; `grep -c "focus-visible:outline-hidden" packages/ui/src/components/TextLink/TextLink.tsx` → prints 1; `git diff a4f4cb8 -- packages/ui/src/components/Field/Field.test.tsx packages/ui/src/components/TextLink/TextLink.test.tsx | grep '^-[^-]'` → prints nothing (no line removed or edited); `git diff --numstat a4f4cb8 -- packages/ui/src/components/Field/Field.test.tsx packages/ui/src/components/TextLink/TextLink.test.tsx | awk '$2 != 0'` → prints nothing; `pnpm exec turbo run build --filter=docs-site` → passes; `grep -c "'@ship-it-ui/ui': patch" .changeset/field-label-id.md .changeset/text-link-forced-colours.md` → prints a count of 1 for each file; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T5 — CopyButton

- **Depends on:** T1, T3
- **Covers:** FR-4, AC-4
- **Files:** `packages/ui/src/components/CopyButton/CopyButton.tsx` (new), `packages/ui/src/components/CopyButton/CopyButton.test.tsx` (new), `packages/ui/src/components/CopyButton/index.ts` (modify), `apps/docs-site/app/(docs)/components/copy-button/page.mdx` (new), `apps/docs-site/examples/copy-button/default.tsx` (new), `apps/docs-site/examples/copy-button/with-label.tsx` (new), `.changeset/copy-button.md` (new)
- **Do:** A button that copies a piece of text to the clipboard and says so. `@ship-it-ui/ui` has none; the docs site has its own, which needs a toast provider and never clears its timer.

  Create `packages/ui/src/components/CopyButton/CopyButton.tsx`: `'use client';`, a `forwardRef<HTMLButtonElement, CopyButtonProps>` with a `displayName`. `CopyButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'value' | 'onCopy' | 'onError'>`, with JSDoc on each prop:
  - `value: string | (() => string)` (required): the text to copy; a function is called when the button is pressed;
  - `children?`: visible words beside the glyph. Without them the button shows the glyph alone and is named by `copyLabel`;
  - `copyLabel?: string` ("Copy"), `copiedLabel?: string` ("Copied"), `failedLabel?: string` ("Copy failed");
  - `resetAfter?: number` (2000): how long, in milliseconds, the confirmation stays;
  - `size?: 'sm' | 'md' | 'lg'` ("sm") and `variant?: 'ghost' | 'secondary' | 'outline'` ("ghost"), passed to the button;
  - `onCopy?: (value: string) => void`, `onError?: (error: unknown) => void`.

  **What it renders.** A fragment of two siblings: the button, and `<StatusRegion message={message} />` from `'../StatusRegion'`. Without `children` the button is `IconButton` from `'../Button'` with `aria-label={copyLabel}`; with `children` it is `Button` with the glyph as its `icon`. Either way its `className` is `cn('focus-visible:outline-hidden', className)`: `Button` and `IconButton` draw focus with a shadow ring only, which forced colours remove. The glyph is `<IconGlyph name="copy" />`, or `name="check"` while copied; give it a `size`, not a font-size class. The button's name does not change when the text is copied: the status region says it. A caller's `onClick` runs first; if it prevents the default, nothing is copied.

  **Behaviour.** On press: resolve the text; set the message to an empty string (so that pressing twice announces twice); then `await navigator.clipboard.writeText(text)` inside `try`. Treat a missing `navigator.clipboard?.writeText` as a failure without calling it. On success: show the check, set the message to `copiedLabel`, call `onCopy(text)`, and start one timer of `resetAfter` that restores the copy glyph and empties the message. On failure: set the message to `failedLabel`, call `onError(error)`, keep the copy glyph, and empty the message after `resetAfter`. A new press restarts the timer. Clear the timer when the component unmounts, and do not set state after unmount.

  **Tests first**, in `CopyButton.test.tsx`. Stub the clipboard with `Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })` and restore it after each test. Use fake timers (`vi.useFakeTimers({ shouldAdvanceTime: true })` so `userEvent` works, with `userEvent.setup({ advanceTimers: vi.advanceTimersByTime })`); the status region needs its 100ms before it shows anything.
  - A press writes the text; a function `value` is called at press time, not at render.
  - After the write resolves, the status region holds "Copied" and the button shows the check glyph (assert by a `data-` attribute you put on the button, such as `data-state="copied"`); after 2,000ms both are back.
  - A second press within the 2,000ms empties the region and fills it again.
  - A rejected write: the region holds "Copy failed", `onError` is called with the error, `onCopy` is not.
  - With `navigator.clipboard` undefined: the same.
  - Without children the button's accessible name is "Copy"; with children "Copy link" it is "Copy link". Both buttons have the class `focus-visible:outline-hidden`, and a caller's `className` is kept beside it.
  - `copiedLabel="Link copied"` is what the region holds.
  - Unmounting during the 2,000ms leaves no pending timer (`vi.getTimerCount()` is 0).
  - A caller's `onClick` that prevents the default stops the copy.
  - No accessibility violation.

  Break the failure branch for one run (treat a rejection as success) and see its test fail.

  **Docs.** `apps/docs-site/app/(docs)/components/copy-button/page.mdx` with two examples: `copy-button/default` (an icon button beside a short code value) and `copy-button/with-label` ("Copy link", and one with `copiedLabel`). Say in plain words that the button needs no toast provider, that a screen reader hears "Copied", and that copying can fail (an insecure page, a refused permission), so the text should stay selectable. Props table. Changeset for `@ship-it-ui/ui`: `CopyButton`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `CopyButton.test.tsx` and the guard tests under `packages/ui/src/styles/`; `pnpm exec turbo run build --filter=docs-site` → passes; `grep -rL "Unknown example" apps/docs-site/out/components/copy-button/index.html` → prints that path; `grep -c "No props metadata" apps/docs-site/out/components/copy-button/index.html` → prints 0; `grep -c "'@ship-it-ui/ui': patch" .changeset/copy-button.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T6 — CodeBlock

- **Depends on:** T5
- **Covers:** FR-5, AC-5
- **Files:** `packages/ui/src/components/CodeBlock/CodeBlock.tsx` (new), `packages/ui/src/components/CodeBlock/CodeBlock.test.tsx` (new), `packages/ui/src/components/CodeBlock/index.ts` (modify), `apps/docs-site/app/(docs)/components/code-block/page.mdx` (new), `apps/docs-site/examples/code-block/default.tsx` (new), `apps/docs-site/examples/code-block/with-title.tsx` (new), `apps/docs-site/examples/code-block/wrapped.tsx` (new), `.changeset/code-block.md` (new)
- **Do:** A block of code, or of any text to be read exactly as written (a URL, a command, a log), with a copy button. It has no syntax highlighting of its own and adds no dependency; a caller who has highlighted markup passes it as `children`.

  Create `packages/ui/src/components/CodeBlock/CodeBlock.tsx`: a `forwardRef<HTMLDivElement, CodeBlockProps>` with a `displayName`. `CodeBlockProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'>`, with JSDoc on each prop:
  - `code: string` (required): the code as plain text; it is what is shown unless `children` are given, and always what the copy button copies;
  - `language?: string`: a short label shown in the header ("ts", "bash");
  - `title?: ReactNode`: shown in the header before the language, such as a file name;
  - `copyable?: boolean` (true);
  - `wrap?: boolean` (false): wrap long lines instead of scrolling sideways;
  - `maxHeight?: number | string`: the greatest height of the code area (a number is pixels); taller code scrolls;
  - `codeLabel?: string` ("Code"): names the scrolling code area when there is no `title`;
  - `copyLabel?`, `copiedLabel?`, `failedLabel?`: passed to the copy button;
  - `children?`: already-highlighted content shown in place of the plain text.

  **Structure.**
  - The root `div`: `border-border bg-panel-2 overflow-hidden rounded-md border`, merged with `className`; other props spread on it.
  - A header row, rendered only when there is a `title`, a `language` or `copyable`: a flex row (`border-border bg-panel flex items-center gap-2 border-b ps-3 pe-1`) holding the title (`text-body-sm text-text min-w-0 truncate`, with an `id` from `useId()`), the language (`text-mono text-text-muted font-mono`), a spacer, and `<CopyButton value={code} …labels />` at the end. The copy button is in the header, outside the scrolling area, so the scroller cannot clip it or carry it away ([a-scroller-clips-what-overhangs-it](../scars/a-scroller-clips-what-overhangs-it.md)).
  - The code area: `<div role="group" tabIndex={0}>`, named by `aria-labelledby` pointing at the title's `id` when there is a `title`, and by `aria-label={codeLabel}` otherwise, with `overflow-auto`, the focus ring of the conventions (`outline-none focus-visible:ring-[3px] focus-visible:ring-focus-ring focus-visible:ring-inset focus-visible:outline-hidden`), and `style={{ maxHeight }}` when given. It is always focusable: whether it overflows cannot be known when it renders, and a scroll area a keyboard cannot reach fails WCAG 2.1.1. It is a `group`, not a `region`: a region is a landmark, and axe's `landmark-unique` rule fails a page with two landmarks of the same name, which a document with two code blocks would have. jsx-a11y flags `tabIndex` on a non-interactive role, so put `// eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex` directly above the attribute, with the reason in a comment above it, as `apps/docs-site/components/docs/DemoFrame.tsx` does near line 25.
  - Inside it `<pre className="m-0 px-3 py-2"><code dir="ltr" className="text-mono text-text font-mono">{children ?? code}</code></pre>`. With `wrap`, the `pre` takes `whitespace-pre-wrap break-words`; without it, `whitespace-pre`.

  **Tests first**, in `CodeBlock.test.tsx`:
  - the code's text is in a `pre`, inside `getByRole('group', { name: 'Code' })` with `tabindex="0"`; `codeLabel` renames it; with `title="install.sh"` the group is named "install.sh" (through `aria-labelledby`) and has no `aria-label`;
  - `language` and `title` show in the header;
  - the copy button is not inside the group (`group.contains(button)` is false), and pressing it writes `code` to a stubbed clipboard, also when `children` show different markup;
  - with `copyable={false}` and no `title` or `language`, there is no button and no header element; with `copyable={false}` and a `language`, there is a header and no button;
  - `wrap` puts `whitespace-pre-wrap` on the `pre`; without it `whitespace-pre`;
  - `maxHeight={200}` gives the group `max-height: 200px`;
  - `className` lands on the root;
  - no accessibility violation for one block, and none for two blocks without a `title` in one container (`axe(container)`; with `role="region"` this fails on `landmark-unique`).

  Break the `children ?? code` choice for one run (always render `code`) and see the `children` test fail. Break the role for one run (`role="region"`) and see the two-block accessibility test fail.

  **Docs.** `apps/docs-site/app/(docs)/components/code-block/page.mdx` with `code-block/default` (a command), `code-block/with-title` (a file name, a language, a long line that scrolls) and `code-block/wrapped` (`wrap` and `maxHeight` on a long text). Say that it does not highlight; that `children` take highlighted markup from the caller's own highlighter while `code` stays what is copied; and that the code area takes keyboard focus so it can be scrolled. Add one sentence: the copy button copies `code` exactly, and that text can hold characters a reader does not see (zero-width characters) or that change the order it is shown in (bidirectional controls), so text copied from code someone else wrote can differ from what it looks like. Props table. Changeset for `@ship-it-ui/ui`: `CodeBlock`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → all pass, including `CodeBlock.test.tsx` and the guard tests under `packages/ui/src/styles/`; `pnpm exec turbo run build --filter=docs-site` → passes; `grep -c "No props metadata" apps/docs-site/out/components/code-block/index.html` → prints 0; `grep -c "Unknown example" apps/docs-site/out/components/code-block/index.html` → prints 0; `grep -c "'@ship-it-ui/ui': patch" .changeset/code-block.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T7 — Markdown

- **Depends on:** T1, T6
- **Covers:** FR-8, FR-9, FR-10, FR-11, FR-12, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12
- **Files:** `packages/markdown/src/Markdown.tsx` (new), `packages/markdown/src/Markdown.test.tsx` (new), `packages/markdown/src/safe-url.ts` (new), `packages/markdown/src/safe-url.test.ts` (new), `packages/markdown/src/labels.ts` (new), `packages/markdown/src/index.ts` (modify), `apps/docs-site/app/(docs)/patterns/markdown/page.mdx` (new), `apps/docs-site/examples/markdown/default.tsx` (new), `apps/docs-site/examples/markdown/heading-level.tsx` (new), `apps/docs-site/examples/markdown/images.tsx` (new), `apps/docs-site/examples/markdown/fences.tsx` (new), `apps/docs-site/examples/markdown/two-documents.tsx` (new), `apps/docs-site/public/examples/markdown-sample.svg` (new), `.changeset/markdown-renderer.md` (new)
- **Do:** A component that renders a string of Markdown with the design system's tokens. The text it renders is often written by someone other than the application (a colleague, an AI tool) and read by someone else again, so what it refuses to render matters as much as what it renders.

  **The rest of this card's instructions are in `docs/agent/plans-reference/boards-and-markdown-packages/T7.md`.** That file is part of this card and is in the repository at your start commit: read all of it before you start, and follow it exactly as you would text written here.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/markdown` → all pass; `pnpm exec turbo run build --filter=docs-site` → passes; `grep -l "list-decimal" apps/docs-site/out/_next/static/chunks/*.css` → prints at least one file; `(cd apps/docs-site && node -e "import('@ship-it-ui/markdown').then(m => console.log('esm', 'Markdown' in m))")` → prints `esm true`; `(cd apps/docs-site && node -e "console.log('cjs', 'Markdown' in require('@ship-it-ui/markdown'))")` → prints `cjs true` (the ES-module-only package, with its real dependencies, still loads through `require()`; if it does not, stop and report what Node printed); `grep -c "No props metadata\|Unknown example" apps/docs-site/out/patterns/markdown/index.html` → prints 0; `grep -c "images={false}" "apps/docs-site/app/(docs)/patterns/markdown/page.mdx"` → prints 1 or more; `grep -c "images={false}" apps/docs-site/examples/markdown/images.tsx` → prints 1 or more; `grep -c "rehype-raw\|dangerouslySetInnerHTML\|innerHTML" packages/markdown/src/Markdown.tsx` → prints 0; `git diff --stat -- apps/docs-site/app/globals.css` → prints nothing; `grep -c "'@ship-it-ui/markdown': patch" .changeset/markdown-renderer.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** L · **Reversibility:** safe

### T8 — MarkdownField

- **Depends on:** T4, T7
- **Covers:** FR-13, AC-13
- **Files:** `packages/markdown/src/MarkdownField.tsx` (new), `packages/markdown/src/MarkdownField.test.tsx` (new), `packages/markdown/src/labels.ts` (modify), `packages/markdown/src/index.ts` (modify), `apps/docs-site/app/(docs)/patterns/markdown-field/page.mdx` (new), `apps/docs-site/examples/markdown-field/default.tsx` (new), `apps/docs-site/examples/markdown-field/in-form.tsx` (new), `.changeset/markdown-field.md` (new)
- **Do:** A textarea for writing Markdown, with a "Write" tab and a "Preview" tab that shows the text rendered. It is one form control: inside a `Field` it takes the field's label, hint and error, and its value is in the form whichever tab is shown.

  **Props.** `MarkdownFieldProps extends Omit<TextareaProps, 'value' | 'defaultValue'>` (`TextareaProps` from `@ship-it-ui/ui`), so every textarea prop passes through to the textarea, plus, with JSDoc:
  - `value?: string` and `defaultValue?: string`: controlled or not, as a textarea;
  - `onValueChange?: (value: string) => void`: called with the text on every change, beside the native `onChange`;
  - `rows` defaults to 8;
  - `renderPreview?: (value: string) => ReactNode`: draws the preview; by default `<Markdown>{value}</Markdown>`. Use it to pass your own `Markdown` settings (fences, heading level, or `images={false}`: the default preview loads images, as `Markdown` does);
  - `labels?: Partial<MarkdownFieldLabels>`: `write` "Write", `preview` "Preview", `mode` "write or preview", `empty` "Nothing to preview yet." (add them to `packages/markdown/src/labels.ts`);
  - `className` goes on the root element; the `ref` goes to the textarea.

  The JSDoc of the component says not to set `maxLength` on a field for long text: a browser drops the keystrokes past it without a message, so let the server's limit be the bound and show it as the field's error.

  **Structure.** `'use client';`. A root `div` holding `Tabs` from `@ship-it-ui/ui` (`variant="pill"`, `value={mode}`, `onValueChange`), with `mode` in state, `'write'` first.
  - `TabsList` with two `Tab`s, `write` and `preview`, each with `className="focus-visible:outline-hidden"` (`Tab` draws focus with a shadow ring only, which forced colours remove). Name the tab list after the field: `const labelId = useFieldLabelId()` (from `@ship-it-ui/ui`), render `<VisuallyHidden id={modeId}>{labels.mode}</VisuallyHidden>` beside it, and give the list `aria-labelledby={[labelId, modeId].filter(Boolean).join(' ')}`. Two fields in one form are then told apart ("Summary write or preview").
  - The Write panel: `<TabsContent value="write" forceMount hidden={mode !== 'write'} tabIndex={-1}>` holding `Textarea` from `@ship-it-ui/ui`. `forceMount` keeps the textarea in the page while Preview is shown, so its value is submitted with the form, the field's label still points at it, and what was typed is kept. Radix does not hide a force-mounted panel by itself, so pass `hidden` yourself; and it gives each panel `tabIndex` 0, which would add a tab stop before the textarea, so pass `-1`. `Textarea` binds itself to the `Field` around it; do not call `useFieldControl`.
  - The Preview panel: `<TabsContent value="preview" className="focus-visible:outline-hidden">` holding a box (`border-border bg-panel min-h-[44px] rounded-md border px-3 py-2`). Radix makes this panel a tab stop, and `TabsContent` draws focus with `outline-none` and a ring only (`packages/ui/src/patterns/Tabs/Tabs.tsx` near line 227), which forced colours remove; the class gives it an outline there. Blank text: `<p className="text-text-muted text-body-sm m-0">{labels.empty}</p>`. Otherwise `renderPreview(text)` or the default.

  **The text shown in Preview.** When `value` is given, it is `value`. When it is not, the textarea is uncontrolled: do not mirror it into state on every key. Read `textareaRef.current.value` when the mode changes to Preview and keep that in state. This also previews what a form `reset()` restored. Merge the forwarded ref with your own.

  **Events.** The textarea's `onChange` calls the caller's `onChange` and `onValueChange(event.target.value)`. Its `onInvalid` shows the Write tab first, inside `flushSync` from `react-dom`, then calls the caller's `onInvalid`: a browser cannot show its message on a hidden control.

  **Tests first**, in `MarkdownField.test.tsx`:
  - a `tablist` with tabs "Write" and "Preview"; Write selected first; each tab has the class `focus-visible:outline-hidden`; after choosing Preview, the `tabpanel` named "Preview" has it too;
  - inside `<Field label="Summary" hint="Markdown." error="Too short">`, the textarea is found by `getByRole('textbox', { name: 'Summary' })`, is described by the hint and the error, and has `aria-invalid`; the tab list's accessible name is "Summary write or preview"; outside a `Field` it is "write or preview";
  - typing, then choosing Preview, shows the text rendered (a `# Title` becomes a heading) and the textarea is still in the document, inside an element with `hidden`; choosing Write shows the same text in it;
  - in a `form` with `name="notes"`, with Preview shown, `new FormData(form).get('notes')` is the text;
  - blank text previews "Nothing to preview yet.";
  - uncontrolled: `defaultValue="a"`, type "b", Preview shows "ab"; after `form.reset()` and choosing Preview again, it shows "a";
  - controlled: `value` and `onChange` from a parent; `onValueChange` is called with the text;
  - firing `invalid` on the textarea while Preview is shown selects Write;
  - `renderPreview` is called with the text and its result is shown;
  - text `Markdown` cannot render (`defaultValue={'>'.repeat(5000)}`): choosing Preview shows it as raw text in a `pre` without throwing, the textarea is still in the document with that value, and choosing Write shows it there unchanged;
  - the Write panel has `tabindex="-1"`; ArrowRight on the Write tab moves to Preview;
  - `rows` is 8 by default and a passed `rows={3}` reaches the textarea; `placeholder` reaches it;
  - no accessibility violation with Write shown and with Preview shown.

  Break `forceMount` for one run (remove it) and see the `FormData` test fail.

  **Docs.** `apps/docs-site/app/(docs)/patterns/markdown-field/page.mdx`: `markdown-field/default` (controlled, alone) and `markdown-field/in-form` (two fields inside `Field`s in a `form`, one with a hint that teaches the syntax, "Markdown: # for a heading, - for a list.", one `required`; a submit button; the posted values shown below the form). Say that the value is submitted whichever tab is shown, that the preview uses `Markdown` (link to its page) and how to pass `renderPreview`, and the `maxLength` advice. Props table. Changeset for `@ship-it-ui/markdown`: `MarkdownField`.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/markdown` → all pass; `pnpm exec turbo run build --filter=docs-site` → passes; `grep -c "No props metadata\|Unknown example" apps/docs-site/out/patterns/markdown-field/index.html` → prints 0; `grep -c "useFieldControl" packages/markdown/src/MarkdownField.tsx` → prints 0; `grep -c "'@ship-it-ui/markdown': patch" .changeset/markdown-field.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T9 — The arithmetic of a move, as pure functions

- **Depends on:** T1
- **Covers:** FR-14, AC-14
- **Files:** `packages/boards/src/types.ts` (new), `packages/boards/src/move.ts` (new), `packages/boards/src/move.test.ts` (new), `packages/boards/src/feedback.ts` (new), `packages/boards/src/feedback.test.ts` (new), `packages/boards/src/index.ts` (modify)
- **Do:** The sortable list and the board, built by later tasks, move items in three ways (a drag, a menu, a dialog) and must report every move the same way. Write that arithmetic once, as pure functions with no React and no DOM, so it can be tested as tables. Nothing here renders.

  **`packages/boards/src/types.ts`** (the public types; export them from `packages/boards/src/index.ts` with `export type`):

  ```ts
  /** One completed move in a sortable list. */
  export interface SortableMove {
    id: string;
    /** Its index before the move. */
    from: number;
    /** Its index after the move. */
    to: number;
    /** The item it now follows, or `null` when it is first. */
    afterId: string | null;
    /** The item that now follows it, or `null` when it is last. */
    beforeId: string | null;
  }
  /** One completed move on a board. */
  export interface BoardMove {
    id: string;
    fromColumn: string;
    toColumn: string;
    /** Its index in `toColumn` after the move. */
    index: number;
    afterId: string | null;
    beforeId: string | null;
  }
  ```

  **`packages/boards/src/move.ts`** (internal; not exported from the index):

  ```ts
  export interface ColumnIds {
    id: string;
    ids: readonly string[];
    acceptsDrop: boolean;
  }
  export interface Place {
    column: string;
    index: number;
  }
  export function neighbours(
    ids: readonly string[],
    index: number,
  ): { afterId: string | null; beforeId: string | null };
  export function reorder(
    ids: readonly string[],
    id: string,
    to: number,
  ): { ids: string[]; move: SortableMove } | null;
  export function placeOf(columns: readonly ColumnIds[], id: string): Place | null;
  export function moveCard(
    columns: readonly ColumnIds[],
    id: string,
    to: Place,
  ): { columns: ColumnIds[]; move: BoardMove } | null;
  export function placesIn(columns: readonly ColumnIds[], id: string, column: string): number;
  export function menuMoves(
    columns: readonly ColumnIds[],
    id: string,
  ): { up: boolean; down: boolean; top: boolean; bottom: boolean; columns: string[] };
  export function signature(columns: readonly ColumnIds[]): string;
  ```

  - `reorder` returns `null` when `id` is not in `ids`, when `to` is outside `0…ids.length − 1`, or when `to` is where the item already is. Otherwise the new order and the move.
  - `moveCard`: `to.index` is the index the card will have in `to.column` once it is there (0 to the column's length, counting without the card when it is the card's own column). `null` when the card or the column is unknown, when the index is out of range, when nothing would change, or when `to.column` is another column with `acceptsDrop` false. Moving within a column is allowed whatever its `acceptsDrop`.
  - `placesIn`: how many places the card can take in `column`: the column's length, plus one when it is not the card's own column.
  - `menuMoves`: `up` and `top` are false for the first item of its column, `down` and `bottom` for the last; `columns` lists the ids of the other columns with `acceptsDrop` true, in order.
  - `signature`: a string that is equal for two sets of columns exactly when they hold the same ids in the same columns in the same order (for example `JSON.stringify` of the ids per column).
  - A list is a board of one column: the list component will call these with a single `ColumnIds`.

  **`packages/boards/src/feedback.ts`** (internal). The components cannot know whether their caller will apply a move, apply it late, refuse it, or put it back, and a person may make a second move before the caller has answered the first. This is the state machine that decides what to tell the user and when. It keeps each item's move on its own, by item id; the hook that uses it (built by a later task) keeps one 10-second timer per item and calls `expired` when it runs out. It imports only from `./move` (`neighbours`, `placeOf`, and the types `ColumnIds` and `Place`):

  ```ts
  export interface PendingMove {
    id: string;
    /** Where the item was on screen before the move. */
    from: Place;
    /** Where the move puts it. */
    to: Place;
    /** At `to`: the item it follows (`null` when first) and the item that follows it (`null` when last). */
    afterId: string | null;
    beforeId: string | null;
    source: 'menu' | 'drag';
  }
  export interface FeedbackState {
    /** Moves reported and not yet answered, by item id, in the order they were reported. */
    pending: ReadonlyMap<string, PendingMove>;
    /** Moves the data has shown, kept to notice a put-back, by item id. */
    settled: ReadonlyMap<string, PendingMove>;
  }
  export type FeedbackEvent = {
    kind: 'moved' | 'notMoved' | 'putBack';
    id: string;
    place: Place;
    focus: boolean;
  };
  export interface FeedbackResult {
    state: FeedbackState;
    /** In the order to announce them: often none, sometimes more than one. */
    events: FeedbackEvent[];
  }
  /** No move pending or settled. */
  export const idle: FeedbackState;
  /** A move was reported to the caller, and the caller did not refuse it. */
  export function reported(state: FeedbackState, move: PendingMove): FeedbackState;
  /** The caller refused the item's move: its callback returned `false`. `columns` is the data now. */
  export function refused(
    state: FeedbackState,
    id: string,
    columns: readonly ColumnIds[],
  ): FeedbackResult;
  /** Ten seconds passed with no answer to the item's move. `columns` is the data now. */
  export function expired(
    state: FeedbackState,
    id: string,
    columns: readonly ColumnIds[],
  ): FeedbackResult;
  /** The data changed (its `signature` differs). `columns` is the data now. */
  export function dataChanged(state: FeedbackState, columns: readonly ColumnIds[]): FeedbackResult;
  ```

  Every function returns a new state and never changes the one it is given (new `Map`s; a `Map` keeps its keys in the order they were added).

  - A move is **at its place** when the item is in `to.column` and either its index there is `to.index`, or the item directly before it is `afterId` and the item directly after it is `beforeId` (`null` at an end). The second rule still counts a move as made when another item was added above it meanwhile (another person's change on a live board).
  - `reported` removes the item's entries from `pending` and `settled` (a new move of an item replaces its earlier one) and adds the move at the end of `pending`.
  - `refused` and `expired`, when the item has a pending move: remove it, and give one `notMoved` event at the item's place in `columns`, with `focus` true when the move's source was `'menu'`; no event when the item is no longer in the data. When the item has no pending move (it was answered already): no change and no event.
  - `dataChanged`, for each pending move in the order they were reported:
    - the item is no longer in the data: remove the move, no event;
    - the move is at its place: move it from `pending` to `settled`, and give a `moved` event at its place, with `focus` true when the source was `'menu'`;
    - otherwise, when a move reported before it was pending when this change arrived (even one this same change settles): keep it pending, no event. A caller that saves before it applies answers moves in the order it got them, so this change may answer only the earlier move;
    - otherwise: remove it, and give a `notMoved` event at the item's place now, with the same `focus` rule.
  - Then, for each settled move whose item has no pending move and was not settled by this same change: when the item is at `from` (same column and index), give a `putBack` event at that place with `focus` false, and remove the move; when the move is still at its place, keep it, with no event; otherwise remove it, with no event.

  **Tests first**, as tables with `it.each`:
  - `neighbours`: first, last, middle, a list of one.
  - `reorder` on `['a','b','c','d','e']`: `b` to 3 gives `['a','c','d','b','e']` with `{ from: 1, to: 3, afterId: 'd', beforeId: 'e' }`; to 0 gives `afterId: null`; to 4 gives `beforeId: null`; to its own index, an unknown id and an index of 9 give `null`.
  - `moveCard` on three columns, one empty, one with `acceptsDrop: false`: to the top of another column; between two cards; into the empty column (`afterId` and `beforeId` both `null`); within its own column; into the closed column from outside (`null`); within the closed column (allowed); to the place it has (`null`); an index past the end (`null`).
  - `placesIn`: own column, another column, an empty one.
  - `menuMoves`: first, last, only item; the closed column absent from `columns`.
  - `signature`: equal for equal copies, different after a move.
  - `feedback` (`feedback.test.ts`), on a list column `['A','B','C','D','E']` and on two columns, every branch described above:
    - a reported move, then data showing it at `to`: one `moved` event at `to`, `focus` true for source `'menu'` and false for `'drag'`, and the move in `settled`; data showing it between its `afterId` and `beforeId` at another index (an item added above): `moved` as well;
    - data that leaves it elsewhere, with no earlier pending move: one `notMoved` event at its place now, and `pending` empty; data without the item: no event, `pending` empty;
    - two moves, B's reported before A's: a change that shows B's only gives `moved` for B and no event for A, which stays pending; a later change that shows A's gives `moved` for A; a change that shows neither gives `notMoved` for B only, and the next such change `notMoved` for A;
    - a second report for the same item: only the second is pending;
    - `refused` and `expired`: one `notMoved` at the item's place in the columns given, with the `focus` rule, and the move gone; for an item with nothing pending, no event and the same state; `expired` after the move was settled: no event; `expired`, then a change that shows the move: no event;
    - a settled move, then data with the item back at `from`: one `putBack` with `focus` false; an unrelated change with the item still at its place: no event and still settled; the item somewhere else: no event, and no longer settled;
    - the state passed in is unchanged after each call.

  Break two things for one run each and see their rows fail: `reorder`'s `beforeId`; the rule that holds back a later item's `notMoved` (give `notMoved` for every pending move not at its place).

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/boards` → all pass; `grep -c "from 'react'\|document\.\|window\." packages/boards/src/move.ts packages/boards/src/feedback.ts` → prints 0 for both files; `grep -c "SortableMove\|BoardMove" packages/boards/src/index.ts` → prints 1 or more; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T10 — SortableList

- **Depends on:** T2, T3, T9
- **Covers:** FR-15, FR-16, FR-19, AC-15, AC-16, AC-17, AC-20
- **Files:** `packages/boards/src/SortableList.tsx` (new), `packages/boards/src/SortableList.test.tsx` (new), `packages/boards/src/MoveHandle.tsx` (new), `packages/boards/src/useMoveFeedback.tsx` (new), `packages/boards/src/labels.ts` (new), `packages/boards/src/test/drag.ts` (new), `packages/boards/src/index.ts` (modify), `apps/docs-site/app/(docs)/patterns/sortable-list/page.mdx` (new), `apps/docs-site/examples/sortable-list/default.tsx` (new), `apps/docs-site/examples/sortable-list/with-controls.tsx` (new), `apps/docs-site/examples/sortable-list/slow-save.tsx` (new), `.changeset/sortable-list.md` (new)
- **Do:** A list whose rows a person can put in order. Each row has one handle. Dragging the handle with a pointer or a finger moves the row. A click on it, or Enter, Space or ArrowDown while it has focus, opens a menu with "Move up", "Move down", "Move to top" and "Move to bottom". The menu is the way for a keyboard, a screen reader, and anyone who cannot drag; there is no keyboard dragging mode. The list is controlled: it reports each move and shows the order it is given.

  **The rest of this card's instructions are in `docs/agent/plans-reference/boards-and-markdown-packages/T10.md`.** That file is part of this card and is in the repository at your start commit: read all of it before you start, and follow it exactly as you would text written here.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/boards` → all pass; `for i in 1 2 3 4 5; do pnpm --filter @ship-it-ui/boards exec vitest run src/SortableList.test.tsx > /dev/null 2>&1 || echo FAILED; done` → prints nothing; `grep -c "KeyboardSensor\|{\.\.\.attributes}" packages/boards/src/SortableList.tsx packages/boards/src/MoveHandle.tsx` → prints 0 for both files; `pnpm exec turbo run build --filter=docs-site` → passes; `grep -l "data-dragging" apps/docs-site/out/_next/static/chunks/*.css` → prints at least one file; `grep -c "No props metadata\|Unknown example" apps/docs-site/out/patterns/sortable-list/index.html` → prints 0; `grep -c "'@ship-it-ui/boards': patch" .changeset/sortable-list.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** L · **Reversibility:** safe

### T11 — Board

- **Depends on:** T10
- **Covers:** FR-16, FR-17, FR-19, AC-17, AC-18, AC-20
- **Files:** `packages/boards/src/Board.tsx` (new), `packages/boards/src/Board.test.tsx` (new), `packages/boards/src/MoveHandle.tsx` (modify), `packages/boards/src/labels.ts` (modify), `packages/boards/src/useMoveFeedback.tsx` (modify, only if the board needs it), `packages/boards/src/dnd.tsx` (new, only if you move shared drag code there), `packages/boards/src/SortableList.tsx` (modify, only to import what you moved to `dnd.tsx`), `packages/boards/src/test/drag.ts` (modify), `packages/boards/src/index.ts` (modify), `apps/docs-site/app/(docs)/patterns/board/page.mdx` (new), `apps/docs-site/examples/board/default.tsx` (new), `apps/docs-site/examples/board/closed-column.tsx` (new), `apps/docs-site/examples/board/in-drawer.tsx` (new), `apps/docs-site/examples/board/large.tsx` (new), `.changeset/sortable-board.md` (new)
- **Do:** A board of columns of cards, such as "To do", "Doing" and "Done". A card moves within its column, to another column, or into an empty column, by dragging its handle or from the handle's menu, which on a board also offers "Move to the top of" each other column. A column can be closed to cards from other columns. Like `SortableList`, the board is controlled: it reports each completed move once, through `onMove`, and shows the columns it is given. The acceptance criteria you are given describe the list's tests "in the same file"; for the board, every check of AC-17 and AC-20 is made in `Board.test.tsx`, with the board's sentences.

  **The rest of this card's instructions are in `docs/agent/plans-reference/boards-and-markdown-packages/T11.md`.** That file is part of this card and is in the repository at your start commit: read all of it before you start, and follow it exactly as you would text written here.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/boards` → all pass; `for i in 1 2 3 4 5; do pnpm --filter @ship-it-ui/boards exec vitest run src/Board.test.tsx > /dev/null 2>&1 || echo FAILED; done` → prints nothing; `pnpm --filter @ship-it-ui/boards exec vitest run src/SortableList.test.tsx` → passes; after the task's commit, `git diff --stat HEAD~1 -- packages/boards/src/SortableList.test.tsx` → prints nothing; `grep -rn --exclude='*.test.tsx' "KeyboardSensor\|{\.\.\.attributes}" packages/boards/src` → prints nothing (test files are skipped: the list's test spreads `attributes` on purpose in one counter-example); `pnpm exec turbo run build --filter=docs-site` → passes; `grep -l "85vw" apps/docs-site/out/_next/static/chunks/*.css` → prints at least one file; `grep -c "No props metadata\|Unknown example" apps/docs-site/out/patterns/board/index.html` → prints 0; `grep -c "'@ship-it-ui/boards': patch" .changeset/sortable-board.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** L · **Reversibility:** safe

### T12 — "Move to…": an exact place, from a dialog

- **Depends on:** T11
- **Covers:** FR-18, AC-19
- **Files:** `packages/boards/src/MoveDialog.tsx` (new), `packages/boards/src/MoveHandle.tsx` (modify), `packages/boards/src/SortableList.tsx` (modify), `packages/boards/src/Board.tsx` (modify), `packages/boards/src/SortableList.test.tsx` (modify), `packages/boards/src/Board.test.tsx` (modify), `packages/boards/src/labels.ts` (modify), `apps/docs-site/app/(docs)/patterns/sortable-list/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/board/page.mdx` (modify), `.changeset/sortable-move-dialog.md` (new)
- **Do:** The move menu moves an item one step, to an end of its list or column, or to the top of another column. Putting a card at position 37 of a column of 200 that way takes dozens of steps. One more menu item, "Move to…", opens a small dialog where the place is typed.

  **What exists.** `SortableList` and `Board` in `packages/boards/src/`, built by earlier tasks. `MoveHandle.tsx` is the handle and its menu: the menu is rendered only for the open item, closes before it runs a move, and returns focus to the handle by id through the component's handle map from its `onCloseAutoFocus`. `useMoveFeedback.tsx` announces a move and, for a move from the menu, focuses the item's handle once the data shows it. `move.ts` holds the arithmetic: `reorder(ids, id, to)` and `moveCard(columns, id, { column, index })` (each `null` when nothing would change), `placeOf`, `placesIn(columns, id, column)` (how many places the item can take in a column: its length, plus one when it is not the item's own) and `menuMoves(columns, id).columns` (the other columns that take drops). Each component computes every move against the order on screen (`dropped`, the order still shown after a drop, else the data) and commits it through one function, `commit`, that calls its callback once and then `report`, or `refuse` when the callback returned `false`, with a source. Read them first.

  **Labels** (`packages/boards/src/labels.ts`). Add to `SortableLabels` and its defaults: `moveTo` "Move to…" (one ellipsis character); `dialogTitle: (label) => "Move {label}"`; `column` "Column"; `position` "Position"; `positionHint: (max) => "1 to {max}"`; `submit` "Move"; `cancel` "Cancel".

  **The menu item.** In `MoveHandle.tsx`, add an optional prop `onMoveTo?: (theme: string | undefined) => void`, called with the `data-theme` the handle already reads when its menu opens (the list and the board have no other way to reach the handle's element, and the dialog needs the same theme). When it is given, the menu ends, after everything else (after the column group on a board), with `<MenuSeparator />` and `<MenuItem className={MENU_ITEM_FOCUS}>{labels.moveTo}</MenuItem>` (the constant every item of this menu takes). Its `onSelect` closes the menu first, sets a ref `openingDialog` to `true`, and calls `onMoveTo()`. In the menu's `onCloseAutoFocus`, still call `event.preventDefault()`; but when `openingDialog` is set, clear it and do not focus the handle. Radix calls `onCloseAutoFocus` from a timer after the menu is gone, when the dialog is already open; focusing the handle behind it would fight the dialog's focus trap. Both components pass `onMoveTo`, so every move menu has the item. It is never disabled: in a list of one item it offers position 1 only.

  **The dialog** (`packages/boards/src/MoveDialog.tsx`, internal, `'use client';`). Read `packages/ui/src/components/Dialog/Dialog.tsx` first. The convenience `Dialog` (near line 144) passes only the root's props on, so it takes no close-focus handler; and with no `DialogTrigger`, Radix would return focus to nothing when it closes. Compose the dialog instead from `DialogRoot`, `DialogContent` (near line 58; it takes Radix's content props, `onOpenAutoFocus` and `onCloseAutoFocus` among them) and `DialogTitle` (exported from `packages/ui/src/components/Dialog/index.ts`), all imported from `@ship-it-ui/ui`. Props:

  ```ts
  interface MoveDialogProps {
    /** The item's label, for the title. */
    label: string;
    /** Where the item is now. */
    current: Place;
    /** Board only: the columns the item may go to, its own first. A list passes none. */
    columns?: readonly { id: string; title: string }[];
    /** How many places the item can take in a column. */
    placesIn: (column: string) => number;
    /** The `data-theme` of the handle's scope, or `undefined`. */
    theme: string | undefined;
    labels: SortableLabels;
    onSubmit: (to: Place) => void;
    onCancel: () => void;
    onCloseAutoFocus: (event: Event) => void;
  }
  ```

  - `<DialogRoot open onOpenChange={(open) => { if (!open) onCancel(); }}>` around `<DialogContent width={360} aria-describedby={undefined} data-theme={theme} onOpenAutoFocus={…} onCloseAutoFocus={onCloseAutoFocus}>`. `aria-describedby={undefined}` tells Radix the dialog has no description on purpose, as `Dialog` does near line 164. Escape and a click outside close it through `onOpenChange`.
  - The title: `<DialogTitle asChild><Heading as="h2" className="text-title text-text mb-4 font-medium">{labels.dialogTitle(label)}</Heading></DialogTitle>`.
  - `<form className="flex flex-col gap-4" onSubmit={…}>` holding:
    - on a board only (`columns` given), `<Field label={labels.column}><Select className="focus-visible:outline-hidden" options={columns.map((c) => ({ value: c.id, label: c.title }))} value={column} onValueChange={changeColumn} /></Field>`. `Select` (`packages/ui/src/components/Select/Select.tsx` near line 193) binds to the `Field` around it, so its trigger, a `combobox`, is named "Column". It passes `className` to that trigger (near line 262), whose focus is `outline-none` and a ring only (near line 67), which forced colours remove; the class gives it an outline there, and it is the first element focused in the board's dialog. Its options are highlighted by colour alone (`SelectItem`, near line 118: a background and a text colour, both removed by forced colours), and the convenience `Select` passes no class to them: that is an existing gap in `ui`, outside this plan (OQ-11). Do not edit `ui` for it.
    - `<Field label={labels.position} hint={labels.positionHint(max)}><NumberInput ref={positionRef} min={1} max={max} value={position} onValueChange={setPosition} /></Field>`, where `max` is `placesIn(column)`. Read `packages/ui/src/components/NumberInput/NumberInput.tsx`: it binds to the `Field`; its input has role `spinbutton` with `aria-valuemin` and `aria-valuemax`; it clamps every typed value to `min … max` (near line 141); it ignores an emptied field, so React puts the last value back; ArrowUp and ArrowDown move it by one. The field therefore never holds a place that does not exist. It does accept a decimal, so round on submit.
    - a row `mt-1 flex justify-end gap-2` with `<Button variant="secondary" className="focus-visible:outline-hidden" onClick={onCancel}>{labels.cancel}</Button>` and `<Button type="submit" className="focus-visible:outline-hidden">{labels.submit}</Button>` (`Button` draws focus with a shadow ring only, which forced colours remove). `Button` defaults to `type="button"` (`packages/ui/src/components/Button/Button.tsx` near line 165): without `type="submit"`, neither the button nor Enter in the field submits.
  - State: `column` starts at `current.column`, `position` at `current.index + 1`. Changing the column sets the position to 1, or back to `current.index + 1` when the column chosen is the item's own; the range follows the column through `max`.
  - Submit: `event.preventDefault()`, then `onSubmit({ column, index: Math.round(position) - 1 })`.
  - First focus: on a board, Radix's default puts it on the first focusable element, the column field; keep that. On a list, the first focusable element would be NumberInput's "Decrement" button, so pass `onOpenAutoFocus` that prevents the default and focuses `positionRef`.

  **In the list and the board.** Each holds `dialogFor: string | null` and renders **one** `<MoveDialog key={dialogFor} … />` while it is set and the item is still in the data; not one per item. An item's `onMoveTo(theme)` sets `dialogFor` to its id and keeps the `theme` it was given, which is the one `MoveHandle` read from the handle for the menu; the dialog takes that `theme`.
  - The list: `current` is the item's place in the order on screen, `placesIn` returns the number of items, and no `columns`. On submit, `reorder(ids, id, to.index)`, where `ids` is the order on screen.
  - The board: `current` is `placeOf(screenColumns, id)`; `columns` is the card's own column followed by those in `menuMoves(screenColumns, id).columns`, each `{ id, title }`; `placesIn` is `(column) => placesIn(screenColumns, id, column)`. On submit, `moveCard(screenColumns, id, to)`. Both use the columns on screen, as every other move does.
  - On submit, set `dialogFor` to `null`. When the result is not `null`, commit the move with source `'menu'` exactly as a menu move is committed (the callback once, then `report`, or `refuse` when it returned `false`), so the announcement and the focus of a menu move apply. A `null` result just closes.
  - `onCancel` sets `dialogFor` to `null` and reports nothing.
  - `onCloseAutoFocus`: `event.preventDefault()`, and focus the item's handle by id through the handle map, as the menu does. It runs after every close (Move, Cancel, Escape, a click outside), and after a move to another column it finds the handle in its new column.

  **Tests first.** Add tests. Four existing tests pin the menu's exact contents and must change, because every menu now ends with a separator and "Move to…"; change these four, in these ways only, and no other existing test. In `packages/boards/src/SortableList.test.tsx`: the test "opens a menu named \"Move B\" on a click, with the four moves, and focus on the menu" expects the items to end with 'Move to…' (five items); the test "gives every menu item the outline of a highlighted item in forced colours" expects 5 items. In `packages/boards/src/Board.test.tsx`: the test "offers \"Move to the top of\" each other column that takes cards, and not a closed one" expects the items to end with 'Move to…' after the column items; the test "has no such group when no other column takes cards" expects the four moves and 'Move to…', and exactly one separator, the one before "Move to…", in place of none. If any other existing test fails, stop and report it. Read the status region the way the existing tests do (`[data-sortable-status]`: dnd-kit renders a second `role="status"` region). Use the timer setup the existing announcement tests in each file use, and `findBy…` or `waitFor` for focus, which Radix moves in a timer after a dialog closes. To set a typed value, use `fireEvent.change(spinbutton, { target: { value: '9' } })`: `userEvent.clear` cannot empty this field (see above). Radix's `Select` needs three browser methods jsdom lacks, which this package's test setup does not stub; at the top of `Board.test.tsx`, stub `Element.prototype.scrollIntoView`, `HTMLElement.prototype.hasPointerCapture` and `HTMLElement.prototype.releasePointerCapture` in the same `if (!…)` form as `packages/ui/src/test/setup.ts` near line 75. Do not edit `packages/boards/src/test/setup.ts`.

  In `SortableList.test.tsx` (items A to E, the parent that applies each move):
  - No `role="dialog"` exists before one is opened. In B's menu, the last menu item is "Move to…", after a `separator`, with the classes of `MENU_ITEM_FOCUS`. Choosing it closes the menu and opens one dialog named "Move B", with focus on the spinbutton named "Position", whose value is 2, with `aria-valuemin="1"`, `aria-valuemax="5"` and the description "1 to 5". A `focus` listener added to B's handle once the menu is open, before "Move to…" is chosen, is not called (wait a tick after the dialog opens: Radix's close focus runs in a timer).
  - ArrowUp twice, then "Move": `onReorder` is called once with `['A','C','D','B','E']` and `{ id: 'B', from: 1, to: 3, afterId: 'D', beforeId: 'E' }`; the dialog is gone; focus is on the button "Move B"; the status region holds "Moved B to position 4 of 5.".
  - Enter in the position field does what "Move" does.
  - "Move" with the position unchanged (2): nothing is called; the dialog closes; focus is on "Move B".
  - The range: a typed `'9'` shows 5, and "Move" puts B last; a typed `'0'` shows 1; a typed `'3.6'` moves B to position 4.
  - "Cancel", and in another run Escape: nothing is called; the dialog is gone; focus is on "Move B".
  - In a list of one item, the hint is "1 to 1", and "Move" calls nothing.
  - With the list inside `<div data-theme="dark">`, the dialog has `data-theme="dark"`.
  - The buttons "Move" and "Cancel" each have the class `focus-visible:outline-hidden`.
  - No accessibility violation with the dialog open (`document.body`, with the `region` rule off, as the conventions say for a portalled popup).

  In `Board.test.tsx` (the board data of T11, with "Blocked" holding B1; the parent that applies each move):
  - T2's dialog: the combobox "Column" shows "To do" and has the class `focus-visible:outline-hidden`; opened, its options are "To do", "Doing" and "Done", in that order, and no "Blocked". B1's dialog lists "Blocked", "To do", "Doing" and "Done".
  - Choosing "Doing" sets "Position" to 1, with `aria-valuemax="3"` and the description "1 to 3"; choosing "To do" again sets it back to 2, with maximum 3.
  - "Doing", then a click in the position field and ArrowUp once (position 2), then "Move": `onMove` is called once with `{ id: 'T2', fromColumn: 'todo', toColumn: 'doing', index: 1, afterId: 'D1', beforeId: 'D2' }`; the dialog is gone; focus is on the button "Move T2" inside Doing's list; the region holds "Moved T2 to Doing, position 2 of 3.".
  - "Cancel", and in another run Escape: nothing is called; focus is on "Move T2" in To do's list.
  - No accessibility violation with the dialog open.

  Break two things, one run each, and see a test fail: remove the dialog's `onCloseAutoFocus` handler (the Cancel and Escape focus checks fail: the dialog has no trigger, so focus falls to `body`); keep the position when the column changes (the reset test fails).

  **Docs.** On each of `apps/docs-site/app/(docs)/patterns/sortable-list/page.mdx` and `apps/docs-site/app/(docs)/patterns/board/page.mdx`, add one short paragraph under "Moving without dragging", and nothing else: the last item of the menu, "Move to…", opens a small dialog where the place is typed (a position; on a board, a column and a position), the quick way to a place far away, such as position 37 of a long column; "Move" makes the move as the menu would, "Cancel" and Escape change nothing, and focus returns to the item's handle.

  **Changeset** `.changeset/sortable-move-dialog.md` for `@ship-it-ui/boards` (`patch`): `SortableList` and `Board`: "Move to…" in an item's move menu opens a dialog where its exact place is typed, a position, and on a board a column.

- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/boards` → all pass; `for i in 1 2 3 4 5; do pnpm --filter @ship-it-ui/boards exec vitest run src/SortableList.test.tsx src/Board.test.tsx > /dev/null 2>&1 || echo FAILED; done` → prints nothing; after the task's commit, `git diff -U0 HEAD~1 -- packages/boards/src/SortableList.test.tsx packages/boards/src/Board.test.tsx | grep '^-[^-]'` → prints only lines of `import` statements and lines from the four tests named above (the changed lists of menu items, the item count, and the separator check); `pnpm exec turbo run build --filter=docs-site` → passes; `grep -c "No props metadata\|Unknown example" apps/docs-site/out/patterns/sortable-list/index.html apps/docs-site/out/patterns/board/index.html` → prints 0 for both files; `grep -c "'@ship-it-ui/boards': patch" .changeset/sortable-move-dialog.md` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T13 — MermaidDiagram, under `@ship-it-ui/markdown/mermaid`

- **Depends on:** T7
- **Covers:** FR-20, FR-21, FR-22, FR-23, AC-21, AC-22, AC-23
- **Files:** `packages/markdown/package.json` (modify), `packages/markdown/tsup.config.ts` (modify), `pnpm-lock.yaml` (modify), `apps/docs-site/package.json` (modify), `.github/dependabot.yml` (modify), `packages/markdown/src/mermaid.ts` (new; the second entry), `packages/markdown/src/mermaid/MermaidDiagram.tsx` (new), `packages/markdown/src/mermaid/MermaidDiagram.test.tsx` (new), `packages/markdown/src/mermaid/render.ts` (new), `packages/markdown/src/mermaid/tokens.ts` (new), `packages/markdown/src/mermaid/tokens.test.ts` (new), `packages/markdown/src/mermaid/sanitize-svg.ts` (new), `packages/markdown/src/mermaid/sanitize-svg.test.ts` (new), `packages/markdown/src/mermaid/scan.ts` (new), `packages/markdown/src/mermaid/scan.test.ts` (new), `packages/markdown/src/mermaid/secure-config.test.ts` (new), `packages/markdown/src/mermaid/labels.ts` (new), `apps/docs-site/app/(docs)/patterns/mermaid-diagram/page.mdx` (new), `apps/docs-site/examples/mermaid-diagram/default.tsx` (new), `apps/docs-site/examples/mermaid-diagram/in-markdown.tsx` (new), `apps/docs-site/examples/mermaid-diagram/theme-scopes.tsx` (new), `apps/docs-site/examples/mermaid-diagram/failed.tsx` (new), `apps/docs-site/examples/mermaid-diagram/untrusted.tsx` (new), `.changeset/markdown-mermaid.md` (new)
- **Do:** A component that draws a Mermaid diagram from its text, in the colours of the theme scope it sits in, and a fence renderer so that `Markdown` draws a `mermaid` fence with it. Both live in a second entry of the package, `@ship-it-ui/markdown/mermaid`. Mermaid is large (1,608 KiB compressed in full) and optional, so only this entry imports it, only in the browser, and it is an optional peer that a consumer installs. The text of a diagram is often written by someone other than the person reading it, so most of this card is about what that text must not be able to do.

  **The rest of this card's instructions are in `docs/agent/plans-reference/boards-and-markdown-packages/T13.md`.** That file is part of this card and is in the repository at your start commit: read all of it before you start, and follow it exactly as you would text written here.

- **Verify:** `pnpm install --frozen-lockfile` → passes; `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/markdown` → all pass; `for i in 1 2 3 4 5; do pnpm --filter @ship-it-ui/markdown exec vitest run src/mermaid > /dev/null 2>&1 || echo FAILED; done` → prints nothing; `pnpm exec turbo run build --filter=@ship-it-ui/markdown` → passes; `grep -c "mermaid\|dompurify" packages/markdown/dist/index.js` → prints 0; `grep -l 'dompurify\|import("mermaid")' packages/markdown/dist/*.js` → prints only `packages/markdown/dist/mermaid.js`; `grep -l "react-markdown" packages/markdown/dist/*.js` → does not list `packages/markdown/dist/mermaid.js`; `grep -c "mermaid" packages/markdown/src/index.ts` → prints 0; `(cd apps/docs-site && node -e "import('@ship-it-ui/markdown/mermaid').then(m => console.log(Object.keys(m).sort().join(' ')))")` → prints `MermaidDiagram mermaidFence`; `node -e "const p = require('./packages/markdown/package.json'); console.log(p.peerDependencies.mermaid, p.peerDependenciesMeta.mermaid.optional, p.exports['./mermaid'].import)"` → prints `^12.4.1 true ./dist/mermaid.js`; `grep -rl "innerHTML" packages/markdown/src` → prints nothing; `grep -c "RETURN_DOM_FRAGMENT: true" packages/markdown/src/mermaid/sanitize-svg.ts` → prints 1 or more; `for f in render sanitize-svg; do grep -o "'details'\|'summary'" packages/markdown/src/mermaid/$f.ts | wc -l; done` → prints 2 twice (both configs forbid both tags); `grep -rl "dangerouslySetInnerHTML\|outerHTML\|insertAdjacentHTML" packages/markdown/src` → prints nothing; `grep -c -x "      mermaid:" .github/dependabot.yml` → prints 1; `grep -c -x "          - 'mermaid'" .github/dependabot.yml` → prints 1; `grep -n -x -e "      mermaid:" -e "      radix:" .github/dependabot.yml` → prints two lines, the `mermaid:` line first; `grep -c "Checked against Mermaid 12.4.1" packages/markdown/src/mermaid/render.ts` → prints 1; `pnpm exec turbo run build --filter=docs-site` → passes; `grep -c "No props metadata\|Unknown example" apps/docs-site/out/patterns/mermaid-diagram/index.html` → prints 0; `pnpm changeset status` → lists `@ship-it-ui/markdown` as patch, and no minor or major bump; `grep -c "'@ship-it-ui/markdown': patch" .changeset/markdown-mermaid.md` → prints 1; `pnpm format:check` → passes
- **Kind:** security · **Size:** L · **Reversibility:** safe

### T14 — The branded test app uses both packages

- **Depends on:** T8, T11, T13
- **Covers:** FR-24, AC-25
- **Files:** `apps/branded-fixture/package.json` (modify), `pnpm-lock.yaml` (modify), `apps/branded-fixture/app.css` (modify), `apps/branded-fixture/app.tsx` (modify), `apps/branded-fixture/fixture.test.ts` (modify), `apps/branded-fixture/README.md` (modify)
- **Do:** `apps/branded-fixture` is this repository's stand-in for a branded consumer: a small private app with its own brand (`ship-it.config.ts`), whose stylesheet `app.css` is compiled and checked by `fixture.test.ts`, and whose page `app.tsx` is typechecked against the packages' entries. It is never run in a browser and never published. This task makes it use the two new optional packages the way a consumer does, and proves with Tailwind's own PostCSS plugin that one `@import` per package compiles that package's classes.

  **What exists when you start.** `@ship-it-ui/boards` exports `SortableList` (props: `items`, `getId`, `getLabel`, `renderItem(item, state)`, `onReorder(ids, move)`, and the HTML attributes of its `ul`, such as `aria-label`) and `Board`. `@ship-it-ui/markdown` exports `Markdown` (its `children` is the Markdown text) and `MarkdownField`; its second entry, `@ship-it-ui/markdown/mermaid`, exports `MermaidDiagram` and `mermaidFence`, and `mermaid` is an optional peer of the package. Each package ships a `tailwind.css`, listed in its `exports`, holding `@source './dist/**/*.js';`: when a CSS file imports it, Tailwind scans that package's build output for class names. Two strings prove that a package's classes were compiled: `list-decimal` (used only by `@ship-it-ui/markdown`, for ordered lists) and `data-dragging` (it appears in compiled CSS only through `@ship-it-ui/boards`'s class `data-[dragging=true]:outline-accent`, whose selector holds `[data-dragging="true"]`). Neither appears in `@ship-it-ui/ui`.

  **What the test does today.** Read `apps/branded-fixture/fixture.test.ts`, lines 114 to 160. The `describe('the consumer stylesheet')` block runs the token CLI so that `.ship-it/tokens.css` exists, then builds the list of class names itself: it splits every `.js` file at the top of `@ship-it-ui/ui`'s `dist` folder into words, adds two classes that app code writes, and passes that list to `compile(…).build(candidates)` from `@tailwindcss/node`. It checks that the compiler declares a source on `ui`'s `dist`, but Tailwind's scanner, the part that reads the files an `@source` line names, never runs. That test would pass even if a package's `@source` pointed at the wrong folder, and it never looks at any package but `ui`. Leave that block, and every existing test, exactly as they are: in this file you only add lines.

  **1. Dependencies.** In `apps/branded-fixture/package.json`, add to `devDependencies`, in alphabetical place:
  - `"@ship-it-ui/markdown": "workspace:*"` and `"@ship-it-ui/boards": "workspace:*"`;
  - `"@tailwindcss/postcss": "^4.3.2"`, the range `apps/docs-site/package.json` uses;
  - `"postcss"` with a caret range on the installed version. `apps/docs-site/package.json` does not list it; run `node -p "require('postcss/package.json').version"` from the repository root. At the planning commit it printed `8.5.34`, so the entry is `"postcss": "^8.5.34"`; if it prints another version, use a caret range on that one.

  Keep `@tailwindcss/node`: the existing test uses it. Do not add `mermaid`, in any field. The app does not import `@ship-it-ui/markdown/mermaid`, and an app that does not import that entry must not need Mermaid: that is what an optional peer is for. Run `pnpm install` and commit the lockfile. Turbo builds a workspace package before this app's `test`, `typecheck` and `lint` tasks because it is a devDependency (`"dependsOn": ["^build"]` in `turbo.json`).

  **2. Tests first**, in `fixture.test.ts`, in one new `describe` placed after the last one. Add lines only. Editing an existing line counts as removing it, so add new import lines instead of extending the existing ones:
  - `import { mkdtemp } from 'node:fs/promises';` directly after the `node:fs` line;
  - `import { tmpdir } from 'node:os';` directly after the `node:module` line;
  - `import tailwindcss from '@tailwindcss/postcss';` and then `import postcss from 'postcss';`, between the `@tailwindcss/node` line and the `vitest` line.

  That is the order the linter's `import/order` rule wants (alphabetical within each group). Every other name you need (`join`, `readFileSync`, `rmSync`, `appDir`, `buildTokens`, `beforeAll`, `describe`, `expect`, `it`) is already imported or defined in the file. Both new imports were typechecked with this repository's `tsconfig` settings outside the repository.

  The `describe` compiles `app.css` twice with the real plugin, once as it is and once with the two package lines removed:

  ```ts
  describe("the optional packages' tailwind.css, through @tailwindcss/postcss", () => {
    const appCss = join(appDir, 'app.css');
    const packageImports = [
      "@import '@ship-it-ui/boards/tailwind.css';\n",
      "@import '@ship-it-ui/markdown/tailwind.css';\n",
    ];
    let entry = '';
    let withoutPackages = '';
    let compiled = '';
    let compiledWithout = '';

    beforeAll(async () => {
      // The override file app.css imports must exist; the first beforeAll deletes it.
      buildTokens(appDir);
      entry = readFileSync(appCss, 'utf8');
      withoutPackages = packageImports.reduce((css, line) => css.replace(line, ''), entry);

      // Automatic source detection scans `base`, by default the working directory:
      // this app, whose test file names the classes looked for. An empty directory
      // leaves the @source lines in the CSS as the only sources.
      const scanDir = await mkdtemp(join(tmpdir(), 'branded-fixture-scan-'));
      try {
        const run = async (css: string) =>
          (await postcss([tailwindcss({ base: scanDir })]).process(css, { from: appCss })).css;
        compiled = await run(entry);
        compiledWithout = await run(withoutPackages);
      } finally {
        rmSync(scanDir, { recursive: true, force: true });
      }
    });

    // the tests below
  });
  ```

  Why `base` is set: the plugin resolves each `@import` from the folder of `from`, but its automatic source detection reads every file under `base`, which defaults to `process.cwd()`, here `apps/branded-fixture`. This test file contains the text `list-decimal`, so with the default, the compile without the two lines would still hold `list-decimal`, and the test could not tell the two cases apart. This was tried outside the repository with `@tailwindcss/postcss` 4.3.3 and the built `ui`: with an empty `base` and the import, both strings were present; without the import, neither was, while `.bg-primary` still was; with a folder holding a file that names `list-decimal` as `base`, `list-decimal` came back without the import. The plugin caches by `from` and `base`, and rebuilds when the input text differs, so the two compiles do not share output.

  The tests:
  - `entry` holds both lines of `packageImports`, and `withoutPackages` holds neither. This guards the `replace`: a line that does not match exactly would otherwise stay in place unnoticed.
  - `compiled` holds `list-decimal` and holds `data-dragging`.
  - `compiledWithout` holds neither `list-decimal` nor `data-dragging`, and still holds `.bg-primary`, so it is a real stylesheet and not an empty or failed compile.
  - The app's own `package.json` (read with `readFileSync` and `JSON.parse`) lists `@ship-it-ui/boards` and `@ship-it-ui/markdown` under `devDependencies`, and none of `dependencies`, `devDependencies`, `peerDependencies` and `optionalDependencies` has a key `mermaid`.
  - The text of `app.tsx` holds `'@ship-it-ui/markdown'` and does not hold `@ship-it-ui/markdown/mermaid`.

  That the app's imports from both packages resolve, with the names and props used, is checked by the `typecheck` task (`tsc --noEmit` over `app.tsx`). It needs no test of its own.

  Run the new tests before steps 3 and 4 and record in your report which fail: the first two (about `app.css`) and the last (about `app.tsx`) should. The third and the `package.json` test pass already; the break list below shows that each can fail.

  **3. `app.css`.** Directly after line 1 (`@import '@ship-it-ui/ui/styles/globals.css';`) and before the brand's `@import './.ship-it/tokens.css';`, add exactly these two lines, and no comment that repeats them:

  ```css
  @import '@ship-it-ui/boards/tailwind.css';
  @import '@ship-it-ui/markdown/tailwind.css';
  ```

  **4. `app.tsx`.** Keep everything the file renders today. Add:
  - `import { Markdown } from '@ship-it-ui/markdown';` and `import { SortableList } from '@ship-it-ui/boards';`, before the `@ship-it-ui/ui` import (alphabetical by module), and `useState` in the `react` import (that line may change; only the test file is add-only);
  - a component `ReleaseSteps` that keeps three items of the shape `{ id: string; title: string }` (for example "Draft the notes", "Run the checks", "Tag the release") in `useState`, and renders `<SortableList aria-label="Release steps" items={steps} getId={(step) => step.id} getLabel={(step) => step.title} renderItem={(step) => step.title} onReorder={…} />`, where `onReorder` puts the items in the order of `ids`: `(ids) => setSteps((current) => ids.flatMap((id) => current.filter((step) => step.id === id)))`;
  - a constant `RELEASE_NOTES` holding a short Markdown text with an ordered list: one sentence, a blank line, then three items `1.`, `2.`, `3.`;
  - in `BrandedPage`, after the `Card`, `<ReleaseSteps />` and `<Markdown>{RELEASE_NOTES}</Markdown>`.

  Do not import from `@ship-it-ui/markdown/mermaid`. The file needs no `'use client';`: no framework runs this app. Do not write `list-decimal` or any `data-[dragging…]` class in `app.tsx`; those classes must reach the stylesheet from the packages.

  **When the packages are not built.** The packages must be built before this test runs. `pnpm exec turbo run test --filter=branded-fixture` builds them first. If you run `vitest` directly (`pnpm --filter branded-fixture exec vitest run`) where `packages/markdown/dist` and `packages/boards/dist` do not exist, or were built before `Markdown` and `SortableList` were added, the two `@import` lines still resolve (`tailwind.css` sits in the package folder, not in `dist`), but each `@source` line finds no file, and the test that looks for `list-decimal` and `data-dragging` in `compiled` fails. That is a missing build, not a bug in your code: run `pnpm exec turbo run build --filter=branded-fixture^...` first.

  If the real plugin cannot be driven this way (the import does not load, `process` rejects, or the types do not check as written here), stop and report what it printed. Do not fall back to `@tailwindcss/node` for these tests.

  **Break four things**, one run each, with `pnpm --filter branded-fixture exec vitest run` (or `typecheck`) after a build; see the named check fail, restore, and list them in your report:
  - remove the `@ship-it-ui/markdown` line from `app.css`: the test that `compiled` holds `list-decimal` fails;
  - remove the `base` option from the `tailwindcss(…)` call: the test that `compiledWithout` holds neither string fails on `list-decimal`, because the scanner now reads this test file;
  - add `"mermaid": "^12.4.1"` to the app's `devDependencies`, without installing: the `mermaid` test fails;
  - import `SortableLists`, a name `@ship-it-ui/boards` does not export, in `app.tsx`: `pnpm --filter branded-fixture typecheck` fails.

  **5. `README.md`.** The app's README says what the app covers. Add one paragraph after the paragraph about the density and type-scale overrides, and change no other paragraph. It says: the app also uses `@ship-it-ui/boards` and `@ship-it-ui/markdown`, and imports each package's `tailwind.css` from `app.css`, as a consumer does; the test compiles `app.css` with `@tailwindcss/postcss`, the plugin a consumer's build runs, finds a class of each package in the output, and finds neither once the two lines are removed; and Mermaid is not a dependency of the app, on purpose, because the app does not import `@ship-it-ui/markdown/mermaid`. (Do not write that Mermaid is "not installed": the workspace's shared `node_modules` holds it for other packages.)

  No changeset: changesets ignores this app (`.changeset/config.json`). Format what you touched with `pnpm exec prettier --write`.

- **Verify:** `pnpm install --frozen-lockfile` → passes; `pnpm exec turbo run test typecheck lint --filter=branded-fixture` → all pass, and the test log shows the new `describe`'s tests passing; `git diff a4f4cb8 -- apps/branded-fixture/fixture.test.ts | grep '^-' | grep -v '^--- a/apps/branded-fixture/fixture.test.ts$'` → prints nothing (no line was removed or edited; the only line starting with `-` is the file header); `git diff --numstat a4f4cb8 -- apps/branded-fixture/fixture.test.ts` → prints one line whose second number is `0` and whose first is greater than 0; `grep -c "tailwind.css';" apps/branded-fixture/app.css` → prints 2; `grep -c "mermaid" apps/branded-fixture/package.json` → prints 0; `grep -c "@ship-it-ui/markdown/mermaid" apps/branded-fixture/app.tsx` → prints 0; `grep -c "list-decimal\|data-\[dragging" apps/branded-fixture/app.tsx` → prints 0; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T15 — Navigation, the installation page, the READMEs, and the whole check

- **Depends on:** T8, T12, T13, T14
- **Covers:** FR-25, AC-24, AC-26
- **Files:** `apps/docs-site/content/navigation.ts` (modify), `apps/docs-site/app/(docs)/get-started/installation/page.mdx` (modify), `packages/boards/README.md` (modify), `packages/markdown/README.md` (modify), `packages/ui/README.md` (modify)
- **Do:** The last task of the plan. It puts the eight new docs pages in the sidebar, tells a consumer how to install the optional packages and get their classes compiled, writes the two new packages' READMEs, and then runs every check of the repository once over the whole branch.

  **The rest of this card's instructions are in `docs/agent/plans-reference/boards-and-markdown-packages/T15.md`.** That file is part of this card and is in the repository at your start commit: read all of it before you start, and follow it exactly as you would text written here.

- **Verify:** `pnpm install --frozen-lockfile` → passes; `pnpm test` → passes; `pnpm typecheck` → passes; `pnpm lint` → passes; `pnpm build` → passes; `pnpm format:check` → passes; `(cd apps/docs-site && node -e "import('@ship-it-ui/markdown').then(m => console.log('esm', 'Markdown' in m && 'MarkdownField' in m))")` → prints `esm true`; `(cd apps/docs-site && node -e "const m = require('@ship-it-ui/markdown'); const s = require('@ship-it-ui/boards'); console.log('cjs', 'Markdown' in m && 'MarkdownField' in m, 'SortableList' in s && 'Board' in s)")` → prints `cjs true true`; `pnpm changeset status 2>&1 | grep -c "NO packages to be bumped at minor\|NO packages to be bumped at major"` → prints 2; `pnpm changeset status 2>&1 | grep -E -c -e '- @ship-it-ui/(ui|icons|boards|markdown)$'` → prints 4; `for f in boards-package markdown-package icons-grip status-region field-label-id text-link-forced-colours copy-button code-block markdown-renderer markdown-field sortable-list sortable-board sortable-move-dialog markdown-mermaid; do if [ ! -f ".changeset/$f.md" ]; then echo "missing: $f"; elif ! grep -q ": patch$" ".changeset/$f.md"; then echo "not patch: $f"; fi; done` → prints nothing (each card's changeset exists and every package in it is `patch`); `for s in components/copy-button components/code-block components/status-region patterns/sortable-list patterns/board patterns/markdown patterns/markdown-field patterns/mermaid-diagram; do f="apps/docs-site/out/$s/index.html"; if [ ! -f "$f" ]; then echo "missing: $s"; elif grep -q "Unknown example\|No props metadata" "$f"; then echo "fails: $s"; fi; done` → prints nothing; `for s in components/copy-button components/code-block components/status-region patterns/sortable-list patterns/board patterns/markdown patterns/markdown-field patterns/mermaid-diagram; do n=$(grep -c "slug: '$s'" apps/docs-site/content/navigation.ts); [ "$n" = 1 ] || echo "$s: $n"; done` → prints nothing; `grep -c "Optional packages" "apps/docs-site/app/(docs)/get-started/installation/page.mdx"` → prints 1 or more; `grep -c "Nothing extra to configure" "apps/docs-site/app/(docs)/get-started/installation/page.mdx"` → prints 0; `grep -c -i "@ship-it-ui/map\|graph-editor\|cytoscape" "apps/docs-site/app/(docs)/get-started/installation/page.mdx"` → prints 0; `grep -c "Optional packages" apps/docs-site/out/get-started/installation/index.html` → prints 1 or more; `grep -c "@import '@ship-it-ui/boards/tailwind.css';" packages/boards/README.md packages/ui/README.md` → prints a count of 1 or more for each file; `grep -c "@import '@ship-it-ui/markdown/tailwind.css';" packages/markdown/README.md packages/ui/README.md` → prints a count of 1 or more for each file; `grep -c "img-src" packages/markdown/README.md` → prints 1 or more; `grep -c "form-action" packages/markdown/README.md` → prints 1 or more; `grep -c "prefetch={false}" packages/markdown/README.md` → prints 1 or more; `grep -c "images={false}" packages/markdown/README.md` → prints 1 or more; `grep -c "## Upgrading Mermaid" packages/markdown/README.md` → prints 1; `grep -c "mermaidFence" packages/markdown/README.md` → prints 1 or more; `git diff a4f4cb8 -- '*.test.ts' '*.test.tsx' | grep '^-[^-]'` → prints nothing (any line printed is reported, not fixed); `git diff --numstat a4f4cb8 -- '*.test.ts' '*.test.tsx' | awk '$2 != 0'` → prints nothing; `git status --short -- .changeset` → prints nothing
- **Kind:** docs · **Size:** M · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: The two packages, empty, and wired into the workspace"]
  T2["T2: A grip glyph"]
  T3["T3: StatusRegion becomes a public component"]
  T4["T4: A hook for a field's label id, and two TextLink fixes"]
  T5["T5: CopyButton"]
  T6["T6: CodeBlock"]
  T7["T7: Markdown"]
  T8["T8: MarkdownField"]
  T9["T9: The arithmetic of a move, as pure functions"]
  T10["T10: SortableList"]
  T11["T11: Board"]
  T12["T12: 'Move to…': an exact place, from a dialog"]
  T13["T13: MermaidDiagram, under `@ship-it-ui/markdown/mermaid`"]
  T14["T14: The branded test app uses both packages"]
  T15["T15: Navigation, the installation page, the READMEs, and the whole check"]
  T1 --> T3
  T1 --> T5
  T3 --> T5
  T5 --> T6
  T1 --> T7
  T6 --> T7
  T4 --> T8
  T7 --> T8
  T1 --> T9
  T2 --> T10
  T3 --> T10
  T9 --> T10
  T10 --> T11
  T11 --> T12
  T7 --> T13
  T8 --> T14
  T11 --> T14
  T13 --> T14
  T8 --> T15
  T12 --> T15
  T13 --> T15
  T14 --> T15
```

- Wave 1: T1, T2, T4 (can run in parallel)
- Wave 2: T3, T9 (can run in parallel)
- Wave 3: T5, T10 (can run in parallel)
- Wave 4: T6, T11 (can run in parallel)
- Wave 5: T7, T12 (can run in parallel)
- Wave 6: T8, T13 (can run in parallel)
- Wave 7: T14
- Wave 8: T15
- Critical path: T1 → T3 → T5 → T6 → T7 → T8 → T14 → T15

## Open questions

- OQ-1 (answered by the maintainer, 2026-12-14): `@ship-it-ui/boards` and `@ship-it-ui/markdown`.
- OQ-2 (answered by the maintainer, 2026-12-14): images are on by default; a caller turns them off with `images={false}` or allows some with a function.
- OQ-3 (non-blocking): the existing optional packages (`map`, `graph-editor`, `cytoscape`) have no line that compiles their own Tailwind classes for a consumer, and the docs site does not compile them either (F-8). Owner: the maintainer — default if unanswered: left as it is; a later plan gives each a `tailwind.css` the same way.
- OQ-4 (non-blocking): when different data arrives during a drag (another person moved a card), the board keeps the drag and reports the drop against the newest data. Whether it should cancel the drag and say so instead. Owner: the maintainer — default if unanswered: as built.
- OQ-5 (non-blocking): heading ids and in-page anchors in `Markdown` (a table of contents for long documents). Owner: a follow-on — default if unanswered: not built; `#…` links are kept as written.
- OQ-6 (non-blocking): a keyboard "pick up and move with the arrows" mode beside the menu. Owner: a follow-on — default if unanswered: not built; the API does not need to change to add it.
- OQ-7 (non-blocking): whether the npm token may create the two new packages (A-1). Owner: the maintainer, who confirms it in npm's token settings before the pull request is merged, because the docs that tell readers to install the packages go live at merge — default if unanswered: the pull request is not merged until it is confirmed.
- OQ-8 (non-blocking): `StatusRegion` announces the same text only once in a row. Whether it should take a way to repeat it. Owner: the maintainer, with the open question on `DataState`'s repeated announcements — default if unanswered: as it is; `CopyButton` empties the message between two copies.
- OQ-9 (answered by the maintainer, 2026-12-14): `CodeBlock` and `CopyButton` live in `@ship-it-ui/ui`.
- OQ-10 (non-blocking): a code block shows and copies its text exactly, so bidirectional control characters (U+202A to U+202E, U+2066 to U+2069) and zero-width characters in text someone else wrote can make a command look like one thing and paste as another. Whether `CodeBlock`, or `Markdown`'s fences, should show such characters as visible markers while copying the text unchanged. Owner: the maintainer — default if unanswered: not built; the `CodeBlock` and Markdown docs pages say it in one sentence each.
- OQ-11 (non-blocking): existing gaps in forced colours inside `@ship-it-ui/ui` that this plan works around or leaves. `Button`, `IconButton`, `Tab`, `TabsContent`, `MenuItem` and `Select`'s trigger draw focus, or the highlighted item, with a ring or a background only; the cards pass a class through `className` to each one they render, so every control the new components show takes focus there. `Select`'s options (`SelectItem`, `packages/ui/src/components/Select/Select.tsx` near line 118) are highlighted by colour alone and the convenience `Select` passes no class to them, so in the board's "Move to…" dialog the highlighted column option is not visible in forced colours. Whether `ui` should fix these in the components themselves. Owner: the maintainer — default if unanswered: a later `ui` change; this plan does not edit them.

## Audit

**Before the plan was written**, the design was challenged by an independent reviewer and three experiments were run outside the repository. What they changed:

- Images in Markdown were proposed off by default (the maintainer later chose on, see below), and Mermaid is hardened in layers: `strict` alone let a diagram's text load from another host (F-33).
- The move menu gained "Move to…" with a dialog; moves are announced when the data shows them, with "not moved" and "put back".
- One menu is rendered, for the open item only, after measuring a menu per item on a board of 1,200 cards (F-37).
- Dragging is tested through the real drag library in jsdom, not a mock (F-38).
- The stylesheet is named `tailwind.css` and listed in `exports`, after testing how Tailwind resolves it (F-9).
- The Markdown package is ES modules only (F-30); `ui` gains `useFieldLabelId`; nothing changes in `graph-tokens`.

**Full review, 2026-12-14.** Seven reviewers (executor, grounding, adversary, scope, security, operations, tests) read the plan against the repository, and a second agent verified each serious finding. They raised 47 points, 33 after merging: 12 confirmed, none blocking the approach; 1 not verified; 20 minor. Every one changed the plan, one in a reduced form. The changes that matter:

- **Mermaid.** Every setting Mermaid has is locked against a diagram's own text, not a written list of five diagram types: a verifier showed a sixth type sending a request while drawing. The second cleaning checks every attribute that can load or post, forbids forms, media and focusable elements, and writes its result as a DOM fragment, so no file uses `innerHTML`. The plan no longer says the second cleaning protects against other users of Mermaid on the page: it protects only the copy placed in the page. The peer range starts at the version tested, one test reads the installed Mermaid without a mock, and a bump of Mermaid arrives alone with a written re-check.
- **Markdown.** Deeply nested text, about 3 KB of it, threw and unmounted the page; the component now limits depth and falls back to the plain text. The docs say that an internal link reaches the app's router link, which may fetch its target on view, and how to turn that off.
- **Moving.** A caller can refuse a move by returning `false`, and a move not answered in 10 seconds is announced as not moved, where before both were silent and a dragged item stayed misplaced. Pending moves are tracked one by one, so two quick moves with a slow save are each announced correctly. A drop outside the list or board is cancelled.
- **Accessibility.** Code blocks and tables are named scroll areas, not landmarks, which failed the accessibility check as soon as a page held two. Each card passes a forced-colours outline to the `ui` controls it renders.
- **The docs site.** Its own prose rules would have overridden the new components inside their live examples; the first task extends the existing exclusion.
- **Checks.** Each card checks its own changeset; the import checks run again on the finished packages; the new packages carry the same guard tests as the others.
- The one reduced finding: characters that are invisible or change direction in copied code are explained on two docs pages and not drawn as markers (OQ-10).

**Recheck, 2026-12-14.** One independent reviewer read the revised plan: 8 of the 11 groups of earlier findings were resolved and 3 partly; it confirmed one new fault (a lint directive in a `.ts` file, where the React lint rules do not load) and raised 5 small points. All nine were applied: the two files are `.tsx`; two more composed controls take the forced-colours outline; the CSS cleaning removes every loading function whole and the cleaning forbids `details` and `summary`; a refused second drag no longer drops a first drag still waiting; the Mermaid code compiles under the repository's strict index checks and creates its cleaner lazily; and three smaller corrections. No further review was run after these nine changes.

**What no review could check.** Stated in the cards, which tell the builder to stop and report if one fails:

- whether the Markdown parser can be called so that an error in it is caught (T7), and whether Mermaid can be imported in the test environment (T13);
- the extended cleaning settings, which are proven only by the tests T13 writes, and one expected drop position on the board, which was worked out and not run (T11);
- everything a screen reader says, and touch on a real device.

**Known limits, written into the plan:** a move made from the menu is not shown until the caller applies it, so a second move made in that gap is computed without the first (FR-15); the options of the dialog's column `Select` show no highlight in forced colours, an existing gap in `ui`.

**At approval, 2026-12-14.** The maintainer approved the plan and answered the three questions put to them: the packages are `@ship-it-ui/boards` and `@ship-it-ui/markdown`; images in Markdown are on by default, where the plan proposed off; `CodeBlock` and `CopyButton` live in `@ship-it-ui/ui`. The name and the image default were then written through the plan by an editor, and the linter passes; no review was run after those edits. The docs and the README say how to turn images off, and recommend it for text written by tools.

**Where the long cards are.** The plan grew past the size the notes index accepts, so the full instructions of T7, T10, T11, T13 and T15 were moved, word for word, into `docs/agent/plans-reference/boards-and-markdown-packages/`; each card says so.

**Linter warnings that stand:** T7, T10, T11 and T13 are size L: each is one component with its tests and its docs page. Some cards name files the linter cannot find (`src/index.ts`, `dist/index.js` and the like): each is a path inside a package the card has already named in full, a file a build writes, or a file in `node_modules`.

## Status

2026-12-15, built: 15 of 15 tasks done on `next-release` (commits `a269f6e` to `f956942`, the fixes after them, then this record), and pushed on the go-ahead the maintainer gave when approving the plan. No pull request is open: the branch carries the other plans of this release too, and the maintainer opens the pull request.

Still to be shown, and by whom:

- **Screen readers:** no test can hear one. The maintainer listens to:
  - a move made from the handle's menu, and one made by dragging ("Moved … to position 2 of 5", and on a board "Moved … to In progress, position 1 of 3");
  - a move a caller undoes ("… was put back at position 1 of 5") and one it refuses or never answers ("… was not moved");
  - the "Move to…" dialog: its name, its fields, and focus returning to the handle;
  - `MarkdownField`: the Write and Preview tabs, and the browser's own message when the field is required and empty;
  - a Mermaid diagram's name, and the message read when a diagram is refused or fails.
- **A real touch device:** dragging was checked with a mouse and with touch events sent by the browser's debugging protocol, not with a finger on a phone.
- **Safari and Firefox:** every browser check here ran in Chrome. Safari does not focus a button when it is clicked, which the focus-after-put-back rule relies on.
- **Publishing:** `@ship-it-ui/boards` and `@ship-it-ui/markdown` are new package names. The npm token the release uses must be allowed to create packages in the scope; the first release shows whether it is.
- **CI:** it runs on pull requests and on `main`, so it first sees this work on the pull request from `next-release`.
- **A Content-Security-Policy in a real consumer:** the Mermaid page says one is required for text written by others. No consumer's policy was tested here.

Tasks and their commits (each `Verify` was run by the executor on the branch before the task counted): T1 `a269f6e` · T2 `982a07d` · T4 `c92831a` · T3 `669e905` · T9 `8d87603` · T5 `266c5af` · T10 `09375e5` · T6 `5c72f67` · T11 `136edec` · T7 `f0830fd` · T8 `3ef33d5` · T12 `9f1ee5a` · T13 `faa5f9a` · T14 `8524a92` · T15 `f956942`.

Fixes after the tasks: `f60fe18` (Mermaid, first security review) · `cf63413` (Markdown, `CodeBlock`, docs examples, the test app's test) · `9beb0f3` (boards, first round) · `5151b07` (Mermaid, second security review) · `ae210b0` (boards, second round) · `2819509` (Mermaid: words, the refusal message, one test) · `a16e875` (Mermaid labels in forced colours) · `699cfbc` (`VisuallyHidden` pinned to its corner).

Corrections to the plan made while building, each because a builder stopped before writing code and reported that a card could not be done as written:

- `1133c29`: T11's check searched test files too, where T10's test holds the forbidden text on purpose; the check now skips test files.
- `dff965f`: T7 expected an address starting with a slash and a backslash to be refused, but the parser has already rewritten it to a same-site address by then; and `react-markdown` has no named `Markdown` export.
- `26ede09`: T12 had to change four existing tests that pinned the handle menu's items; the card now names them.
- `1c66938`: wording after the first security review.

Checks:

- **On `f956942`, all fifteen tasks:**
  - `pnpm test:force` 22 of 22 tasks, 3,488 tests (`@ship-it-ui/ui` 2,150, `@ship-it-ui/markdown` 387, `@ship-it-ui/boards` 263);
  - `pnpm typecheck:force` 23 of 23, `pnpm lint` 23 of 23, a forced `pnpm build` 12 of 12, `pnpm format:check` passes;
  - `pnpm changeset status` lists patch bumps only;
  - the eight new docs pages build with their examples and props tables, each with one navigation entry; the installation page has "Optional packages";
  - both packages load as ES modules, and `@ship-it-ui/markdown`'s main entry holds neither Mermaid nor DOMPurify.
- **On `699cfbc`, after every fix:**
  - `pnpm test:force` 22 of 22 tasks, 3,660 tests (`@ship-it-ui/ui` 2,152, `@ship-it-ui/markdown` 484, `@ship-it-ui/boards` 328, `@ship-it-ui/tokens` 322, `@ship-it-ui/shipit` 213, `@ship-it-ui/graph-editor` 42, `branded-fixture` 30, `@ship-it-ui/icons` 25, `@ship-it-ui/cytoscape` 25, `@ship-it-ui/next` 25, `@ship-it-ui/graph-tokens` 11, `@ship-it-ui/map` 3);
  - the forced typecheck 23 of 23, lint 23 of 23, a forced build 12 of 12, the format check passes, patch bumps only;
  - the boards suite and the Mermaid tests each ran five more times, clean;
  - no file under `packages/markdown/src` uses `innerHTML`, `outerHTML`, `insertAdjacentHTML` or `dangerouslySetInnerHTML`;
  - no test file that existed before this plan lost a line (`fixture.test.ts`, `Field.test.tsx`, `TextLink.test.tsx` and `VisuallyHidden.test.tsx` only gained lines).
  - the plan linter's 118 errors are all of the after-the-build kind: 117 files marked new that now exist, and one line of evidence in `DataState.tsx` past the end of a file T3 shortened.

In a browser, on the built docs site (Chrome driven by `playwright-core`, the mouse moved in timed steps; run by the executor, apart from the reviewers' runs named above):

- **`SortableList`:**
  - a drag of row 1 onto row 4 moves it and says "Moved Write the plan to position 4 of 5";
  - a drop well to the right of the list is cancelled and nothing is said;
  - with the page scrolled during the drag, a drop on the last row lands there and is announced;
  - the menu's "Move down" moves the row and focus follows it; a digit typed in the "Move to…" dialog replaces the value;
  - after a drag of row 1 to row 2, "Move down" on the new first row says only "Moved Review the plan to position 2 of 5" (before `ae210b0` it also said the first row was put back);
  - a row held at the bottom edge of the window scrolls the page's content within the room it had, and the list's document stays the window's height (before `699cfbc` the whole page slid away);
- **`Board`:**
  - entering a column level with the lower half of a card puts the dragged card after it; a column's blank area puts it at the end; the same column works in both directions; a drop far above the board is cancelled;
  - "Move to the top of In progress" from the menu moves the card and focus follows it;
  - at 375px and 320px a column is 85% of the board and the first column's handles are inside the board;
  - in a drawer: Escape during a drag stops the drag and the drawer stays open; the next drag moves and is announced; Escape after the drop closes the drawer;
  - a card held inside the board's right edge stops at the board's real scroll limit (142px, give or take the card itself) instead of running on to 1,154px into an empty board; dragged into the last column that way, it lands in Done and is announced;
  - scrolling past the end of the page's content no longer moves the page (before `699cfbc` it slid 3,393px into blank space).
- **`CopyButton`:** the text reaches the clipboard, "Copied" is announced, and the button's name does not change.
- **`CodeBlock`:** with the page set right to left, the code area stays left to right and starts at the left edge.
- **`Markdown`:** a link to another site carries `rel="noopener noreferrer"` and says it opens in a new tab; images show; each document's footnote back link is numbered; no heading level is skipped on the page.
- **`MarkdownField`:** the textarea is named by its field label; Preview shows the rendered text while the textarea stays mounted and keeps its value; Write shows it again.
- **`MermaidDiagram`:**
  - every request the page makes goes to the local host (47 of 47), with no console errors;
  - the diagrams are drawn again in the other theme (node fill and label colour both change);
  - no drawing holds anything focusable;
  - in forced colours, under a light and a dark system scheme, a node label is the theme's text colour on the theme's node (after `a16e875`; before it the label was black on the dark node).
- **Not run by the executor:** a screen reader, a touch device, Safari, Firefox.

Reviews, and what each changed:

- **First security review of the Mermaid entry** (after T13): one blocker (a state or block diagram's `classDef` loaded CSS from another host while Mermaid drew) and four majors (labels redefining page names, a focusable element in the hidden drawing host, `image-set()` outside style attributes, protections with no test). Fixed in `f60fe18`.
- **Second security review** (of `f60fe18`): the earlier findings were closed, and it found a second route: a C4 style statement holding a CSS escape passed the check because the check looked for escapes only on lines with certain keywords. It also found that the same pattern took 8.8 seconds on 400 KB of text, and that ordinary diagrams were refused. The maintainer chose "Fix it and review once more". Fixed in `5151b07`: escapes are decoded across the whole text, the rules read the raw and the decoded text, the slow pattern is gone, text over 50,000 characters is refused.
- **Third review of the Mermaid entry.** An open-ended attack review was started, as the maintainer approved, and was stopped part-way by the model's safety safeguards before it reported anything. It was not worked around. A narrower verification review ran in its place: the code against its own claims, the inputs the earlier reviews reported re-run in Chrome on the built docs, the check timed on long inputs, forty-five ordinary diagrams, protections removed one at a time, and the time limits. It did not try to invent new inputs, so it is weaker than the review that was approved. It found nothing blocking: 53 requests, all to the local host; every reported input refused; no pattern slower than linear (400,000 backslashes in 10 ms); 16 of 17 removed protections noticed by the tests. It found the docs promised more than the code does and that 7 of 45 ordinary diagrams are refused. The words, the refusal message and the missing test were fixed in `2819509`; the check itself was left exactly as reviewed (see "Left open").
- **Three reviews of the whole change** (on `f956942`: code, tests, accessibility and docs in Chrome with axe). Blocking: a drop cancelled without a word when anything scrolled during the drag; a false "was put back"; a menu move's time-out wiping another item's waiting drop; focus lost after a put-back into another column; Mermaid labels unreadable in forced colours; and seven behaviours no test could fail on (of 364 faults put in, 299 were caught). Fixed in `cf63413`, `9beb0f3` and `5151b07`.
- **One review of those fixes** (on `5151b07`, in Chrome with a stepped mouse and touch events): the Markdown, `CodeBlock`, docs and test-app fixes all hold; 36 of 37 fixes, undone one at a time, made a test fail. Two boards faults were still there, and the executor's own Chrome run found the same two: "was put back" announced after a simple swap back, and the list or board scrolling away into empty space while an item is held at or past an edge. Fixed in `ae210b0` and checked again in Chrome by the executor. By the process's rule there was no second review of fixes, so `ae210b0`, `2819509`, `a16e875` and `699cfbc` were checked by the executor's tests and Chrome runs only.
- **The executor's own Chrome run** also found that the forced-colours fix in `5151b07` did not work in a browser (its test checked a class name): labels inside a `foreignObject` still took the system's text colour. Fixed in `a16e875` and seen working under a light and a dark system scheme.
- **The executor's Chrome run of `ae210b0`** found why a held list still slid away: `VisuallyHidden`, which existed before this plan, is `position: absolute` with no offsets, so each `StatusRegion` far down an inner scroll area was laid out on the page itself and made the whole document scrollable (3,993px on the board page, 14,247px on the Mermaid page). Scrolling past the end of the content slid the page into blank space, and a drag's auto-scroll used the document. Fixed in `699cfbc` (`top: 0`, `inset-inline-start: 0`): every new page's document is the window's height again.

Done differently from the plan:

- **`SortableList.tsx` shares its drag logic with `Board` through a new `dnd.tsx`** (the pointer kept for judging a drop, the Escape guard, the scroll limits, the dropped order). T11 moved it there so the two components could not drift apart.
- **The first examples list in T1 changed** when the docs' prose styles were told to leave example previews alone.
- **A drop is judged from the real pointer.** The plan's design worked the pointer out from where it was pressed plus dnd-kit's `delta`, and `delta` includes scrolling.
- **"Put back" goes by neighbours.** A move the caller undoes is announced as put back only when the item returns between the items it left, and no longer once someone moves another item to or from beside it, or those items are removed. A real put-back after that is shown and not announced: the reviews found the looser rule announced put-backs nobody made. A refused move counts as such a move too, so it can cost an announcement, never cause a false one.
- **A scroll limit during a drag**, which the plan did not have: no ancestor may scroll further than it could when the drag began.
- **The Mermaid check before drawing** is stricter and wider than the plan's (see the reviews): it decodes CSS escapes, reads the whole text, and refuses text over 50,000 characters.
- **The Mermaid refusal message** reads "This diagram was not drawn because its text looks as if it could load an image or a style from another place. Its source is shown instead."; the plan's wording said only that the diagram asks for an image.
- **`labels.footnoteBack`** takes a string or a function, and the back links are numbered; the plan had one string for every link.
- **Very deeply nested Markdown** takes about a second to parse before the depth guard answers; the guard stops the render, not the parse.

Left open:

- **A sandboxed-frame renderer for Mermaid.** A check that reads text before Mermaid draws cannot be proven complete: two reviews each found a route the check before them missed. The docs say so and require a Content-Security-Policy for text written by others. Drawing inside a sandboxed frame would close the class; it is a follow-up, not part of this plan.
- **Ordinary diagrams the check refuses.** A line that holds `image(`, `url(` or `src(` with a colon, `//` or a backslash later on the same line is refused, so a gantt task called "Optimise image(s)" or a method written `+url(base: string): string` shows its source and the message. Narrowing the rule to the call's own argument would draw them, and is a change to the check that should have its own review; it was not made after the last one. The docs list the cases and how to reword them.
- **Text Mermaid itself decodes after the check** (entity codes, escapes its parser collapses) is read by neither pass. No route through it is known in Mermaid 12.4.1.
- **A Mermaid draw that never settles** blocks Mermaid's own queue until the page is reloaded: each later diagram fails after its own 20 seconds. Mermaid's call cannot be cancelled.
- **Two waiting drops:** when the earlier of two unanswered drops times out, the later one is shown undone too until its data arrives. Documented, not changed.
- **A data change that does not yet show a waiting move** is taken as its answer ("not moved"). Documented: a caller should not re-render with older data while a save is in flight.
- **Dropping on a card's lower half** puts the card after it only for the first card met on entering a column; after that the usual sorting applies. What is shown and what happens always agree.
- **Faults in `@ship-it-ui/ui` the accessibility review met and this plan did not touch:** the "Done" `Badge`'s contrast and `NumberInput` in forced colours.
- **The docs site's own layout** scrolls sideways at 375px on every page; it did before this plan.

## Related

- [branded-consumer-support-handoff](../status/branded-consumer-support-handoff.md): item 7 of the hand-off; what is left after this plan is the theme controller
- [app-shell-and-section-navigation](app-shell-and-section-navigation.md): the plan before this one
- [monorepo-package-split](../decisions/monorepo-package-split.md) and [separate-renderer-packages](../decisions/separate-renderer-packages.md): why these are separate packages
- [link-provider-over-aschild](../decisions/link-provider-over-aschild.md), [nested-theme-scopes-over-inverse-tokens](../decisions/nested-theme-scopes-over-inverse-tokens.md), [new-components-default-labels-follow-the-voice-guide](../decisions/new-components-default-labels-follow-the-voice-guide.md), [v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md): decisions the cards follow
- [a-live-region-filled-as-it-mounts-is-not-announced](../scars/a-live-region-filled-as-it-mounts-is-not-announced.md), [a-shadow-focus-ring-vanishes-in-forced-colours](../scars/a-shadow-focus-ring-vanishes-in-forced-colours.md), [radix-dialog-takes-escape-before-a-controls-own-handler](../scars/radix-dialog-takes-escape-before-a-controls-own-handler.md), [a-scroller-clips-what-overhangs-it](../scars/a-scroller-clips-what-overhangs-it.md), [ci-strict-resolution-masks](../scars/ci-strict-resolution-masks.md), [turbo-build-order-ignores-peer-dependencies](../scars/turbo-build-order-ignores-peer-dependencies.md), [git-stash-is-shared-by-every-worktree](../scars/git-stash-is-shared-by-every-worktree.md): traps the cards name
- [a-form-control-binds-to-its-field-with-usefieldcontrol](../patterns/a-form-control-binds-to-its-field-with-usefieldcontrol.md): how the Markdown field binds
- [no-signature-in-commits](../instructions/no-signature-in-commits.md): the standing instruction on commit messages

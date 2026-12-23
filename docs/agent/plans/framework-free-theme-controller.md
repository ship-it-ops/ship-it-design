---
type: plan
status: completed
approval: approved
created: 2026-12-15
updated: 2026-12-15
summary: 'A theme controller not tied to Next.js: light, dark and system, stored in localStorage or a cookie and applied before paint by a generated inline script, in a React-free `@ship-it-ui/ui/theme` subpath; a hook, a script component and a mode control in `@ship-it-ui/ui`; `@ship-it-ui/next` unchanged; the docs site moved onto it'
author: claude-opus-5-5
tags: [theme, dark-mode, ssr, hydration, packaging, next, docs-site]
importance: core
plan_format: 2
base: next-release@19fd134
---

# Plan: a theme controller not tied to Next.js

## Summary

Add a theme controller to `@ship-it-ui/ui` for any stack: light, dark and system, remembered in localStorage or a cookie, following the system while in system mode, and applied before the first paint by a generated inline script. The functions ship only in a new React-free subpath, `@ship-it-ui/ui/theme` (usable from a server layout, a Vite config or a plain page); the root adds `useThemeMode`, `ThemeScript`, `ThemeModeControl`, `MenuRadioItem` and the types; `useTheme` goes through a running controller; `@ship-it-ui/next` does not change; the docs site uses the controller. The biggest risk is the script and the controller disagreeing; a table test compares them for every case. A spike first stops the plan if the subpath cannot be built free of React, or if hydration over the script's change is not quiet. Done when the suite passes, the branded test app shows the built subpath React-free and runs the documented Vite plugin, and the docs site in Chrome keeps the choice across reloads, follows an emulated system change and never paints a wrong first frame.

## Context

- **Problem:** A Ship-It app can switch dark and light with `useTheme`, but nothing remembers the choice and there is no "follow the system" (`packages/ui/src/hooks/useTheme.ts:24`). Storing the choice and setting it before the first paint exists only for Next.js, through a cookie holding dark or light (`packages/next/src/ThemeBootstrap.tsx:47`); the docs site keeps a third copy in localStorage (`apps/docs-site/app/layout.tsx:30`). An app on another stack, such as a branded consumer's single-page app with a static `index.html`, must write its own store, boot script and system listener, and the components that watch `data-theme` on `<html>` work only if that code always writes a concrete value.
- **Why now:** It is the last item of the hand-off for the branded consumer (`docs/agent/status/branded-consumer-support-handoff.md:166`), and the first plan left it out on purpose as a follow-on (`docs/agent/plans/branded-consumer-theming-and-links.md:57`). Until it exists, the consumer keeps its own controller beside the design system.
- **Request:** The maintainer said "GO ahead and do it - use opus" to planning the hand-off's last item, "a theme controller outside any one framework" (`docs/agent/status/branded-consumer-support-handoff.md:166`): light, dark and system, remembered, and applied by a script before the first paint.

## Success criteria

The request names the item, not the outcomes. These criteria are inferred from the hand-off and from discovery; the maintainer confirms them at approval.

- SC-1: An app on any stack can offer light, dark and system, remembered across visits, with no frame painted in the wrong theme on load, using only Ship-It exports. A static HTML page with one inline script and the controller is enough; Next.js is not needed. (inferred)
- SC-2: "System" follows the operating system's setting live while the page is open. With localStorage (the default), a choice made in one tab reaches the other open tabs at once; with cookie storage, other tabs take it on their next load. (inferred; cross-tab narrowed to localStorage by the design review)
- SC-3: Existing code keeps working. `useTheme`, the `Theme` type, `@ship-it-ui/next` (`ThemeBootstrap`, `ThemeToggle`, the cookie helpers) and every component that watches `data-theme` on `<html>` behave as before in apps that do not adopt the controller, and adopting it needs no change to them. (inferred)
- SC-4: Server rendering is safe: no hydration mismatch, no read of `document`, `window` or storage during render, and the code runs in jsdom without `matchMedia`. (inferred)
- SC-5: The docs site uses the controller itself (its own copy goes), and the docs explain the set-up for a static page, a single-page app and Next.js. (inferred)
- SC-6: In forced colours (Windows high contrast), the Light / Dark / System control shows which mode is checked and where keyboard focus is, and so does a highlighted dropdown menu item. (stated: the maintainer chose "Fix it in this plan" at approval)

### Visible changes

- V-1: When a controller runs, `useTheme().setTheme` and `toggle` go through it: the choice is stored, and dark is written as `data-theme="dark"` instead of removing the attribute. Without a controller nothing changes. Why: One source of truth when old and new code meet.
- V-2: `useTheme` no longer misses an outside change of `data-theme` that follows a `setTheme('dark')` on a page with no attribute. Why: A bug found in discovery (F-3).
- V-3: `@ship-it-ui/ui` gains a second entry, `@ship-it-ui/ui/theme`, the only one exporting the theme functions; the root gains components, hooks and types. Why: a React-free import for servers, build scripts and plain pages.
- V-4: In an app that starts the controller, `<html>` carries `data-theme="dark"` for dark. The CSS is identical (F-6); the boards move menu now gets `data-theme="dark"` from `<html>`, which changes nothing it shows (F-7). Why: the controller always writes a concrete value.
- V-5: Docs site: the topbar's theme button becomes a menu with Light, Dark and System; its own inline script and toggle go; readers keep their stored choice (same key, `theme`). Why: The docs site uses what it documents.
- V-6: `@ship-it-ui/next`: no change to its code, and no changeset. New tests pin `ThemeBootstrap`'s output and show `ThemeToggle` using a running controller (V-1). Why: No new hydration warnings on a patch; Next.js apps get three modes from `ThemeScript`.

## Non-goals

- A `theme-color` meta tag kept in step with the theme (the docs give a recipe with `subscribe`).
- Suppressing CSS transitions while the theme switches.
- Live cross-tab updates for cookie storage (no `BroadcastChannel` in this version).
- Custom storage adapters; only `'local'` and `'cookie'`.
- A target other than `<html>`. Nested theme scopes stay static `data-theme` attributes.
- A CSS `prefers-color-scheme` fallback for pages without script.
- New themes beyond light and dark, and per-tenant runtime theming (ruled out by the maintainer earlier).
- A `data-theme-mode` attribute on `<html>` (it would need its own hydration handling).
- Reading "system" on the server. The server cannot know the operating system's setting; the client script resolves it.
- Any change to the token CSS. Dark stays the default when no attribute is set.
- Any change to `@ship-it-ui/next`'s code; a Next.js app renders `ThemeScript` with `storage: 'cookie'` (the review cut a `modes` prop).

## Constraints

- This repository is public. No consumer or product outside it is named in code, tests, docs, changesets or commit messages: "a branded consumer".
- No new runtime dependency in any published package. Two development dependencies (`jsdom` and `vite`, both already in the lockfile) are added to the private `apps/branded-fixture` app.
- `@ship-it-ui/ui/theme` imports no React, carries no `'use client'` and touches no browser global at module scope: it is imported from Node (a Vite config, a server layout).
- `'use client'` on interactive files only; pure files carry none; tsup's `treeshake` stays off ([ssr-rsc-support-strategy](../decisions/ssr-rsc-support-strategy.md)).
- No read of `document`, `window` or storage in render or in a `useState` initializer ([hydration-theme-mismatch](../scars/hydration-theme-mismatch.md)).
- `matchMedia` is called only on a path the caller opted into, and only when it exists ([jsdom-has-no-matchmedia](../scars/jsdom-has-no-matchmedia.md)).
- Dark stays the default theme of the tokens ([dark-first-oklch-theming](../decisions/dark-first-oklch-theming.md)); `data-theme` on any element stays a scope ([nested-theme-scopes-over-inverse-tokens](../decisions/nested-theme-scopes-over-inverse-tokens.md)).
- Additive only: no export, prop or prop value is removed or renamed. Existing tests are not edited; cards that touch an existing test file only add cases.
- Every changeset is `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)).
- Commit messages carry no agent signature, no `Co-Authored-By` trailer and no session link ([no-signature-in-commits](../instructions/no-signature-in-commits.md)).
- Built on `next-release`. No pull request until the maintainer says so; a push needs its own go-ahead.
- Node 24 and pnpm 9.12.0.

## Facts and assumptions

- F-1: `useTheme` has `type Theme = 'dark' | 'light'`, starts at `'dark'` on server and client, writes `data-theme="light"` or removes the attribute for dark, and keeps its state in step through a `MutationObserver` on `<html>`. Nothing is stored and there is no system mode — `packages/ui/src/hooks/useTheme.ts:5`, `packages/ui/src/hooks/useTheme.ts:24`, `packages/ui/src/hooks/useTheme.ts:36-41`, `packages/ui/src/hooks/useTheme.ts:54`
- F-2: `useTheme` and `Theme` are exported from the hooks barrel and so from the root entry — `packages/ui/src/hooks/index.ts:11`, `packages/ui/src/index.ts:17`
- F-3: A bug: `setTheme('dark')` sets `internalMutation` to true and calls `removeAttribute`; when the attribute is already absent no mutation is queued, the flag stays true, and the observer swallows the next outside change — `packages/ui/src/hooks/useTheme.ts:36-41`, `packages/ui/src/hooks/useTheme.ts:55-58`
- F-4: `@ship-it-ui/next`: `ThemeBootstrap`'s script reads the cookie `ship-it-theme` (dark or light only) and sets `light` or removes the attribute; `getThemeFromCookies` returns `Theme | undefined`; `/server` re-exports the cookie helpers; `ThemeToggle` calls `useTheme().setTheme` and writes the cookie — `packages/next/src/ThemeBootstrap.tsx:47`, `packages/next/src/theme-cookie.ts:10`, `packages/next/src/theme-cookie.ts:16`, `packages/next/src/theme-cookie.ts:35`, `packages/next/src/server.ts:17`, `packages/next/src/ThemeToggle.tsx:37`
- F-5: The docs site has its own copy: an inline script reading `localStorage.theme` (light only), a toggle writing it, mounted in the topbar; it is a static export, so it has no cookies — `apps/docs-site/app/layout.tsx:30`, `apps/docs-site/components/shell/ThemeToggle.tsx:30`, `apps/docs-site/components/shell/AppTopbar.tsx:50`, `apps/docs-site/next.config.mjs:18`
- F-6: Dark is the token default with no attribute; `[data-theme='dark']` and the light block are selectors too; `color-scheme` is dark on `html` and on any `[data-theme='dark']`, so writing `data-theme="dark"` on `<html>` changes no CSS. Nothing uses `prefers-color-scheme` in CSS — `packages/tokens/src/emit-css.ts:204`, `packages/tokens/src/emit-sparse.ts:327`, `packages/ui/src/styles/globals.base.css:274`, `packages/ui/src/styles/globals.base.css:284`
- F-7: Every runtime reader watches `data-theme` on `<html>`: cytoscape, graph-editor, the Mermaid diagram (also the system scheme), and the boards move handle (nearest `[data-theme]` scope). So "system" must still resolve to a concrete value on `<html>` — `packages/cytoscape/src/useShipItStylesheet.ts:58`, `packages/graph-editor/src/theme-bridge.ts:119`, `packages/markdown/src/mermaid/MermaidDiagram.tsx:200`, `packages/boards/src/MoveHandle.tsx:125`
- F-9: `@ship-it-ui/ui` builds one entry, ESM and CJS, with the preserve-directives plugin and `treeshake: false`; `exports` has `.`, three stylesheets and `package.json`; the built root starts with `'use client'` — `packages/ui/tsup.config.ts:5`, `packages/ui/tsup.config.ts:15`, `packages/ui/package.json:28`; ran: `head -1 packages/ui/dist/index.js` → `'use client';`
- F-10: Subpath precedents: `@ship-it-ui/next` builds two entries in ESM and CJS with `exports` `./server` (`types`, `import`, `require`), and its built server bundle is checked for `'use client'` by a test that skips when `dist` is missing; `@ship-it-ui/markdown` builds `./mermaid` (ESM only) — `packages/next/tsup.config.ts:5`, `packages/next/package.json:34`, `packages/next/src/server.test.ts:61`, `packages/markdown/tsup.config.ts:5`, `packages/markdown/package.json:31`
- F-11: Turbo's `test` depends on `^build` only, so a package's own `dist` may be missing or rebuilding during its tests; `apps/branded-fixture` tests ui's built output after ui is built, in the `node` environment, with no `jsdom` dependency — `turbo.json:27`, `apps/branded-fixture/fixture.test.ts:17`, `apps/branded-fixture/vitest.config.ts:5`
- F-12: The workspace packages are linked per app, not at the root: `@ship-it-ui/ui` resolves from `apps/branded-fixture`, `apps/docs-site` and `packages/next`, not from the repository root — ran: `ls node_modules/@ship-it-ui apps/branded-fixture/node_modules/@ship-it-ui` → root has only `eslint-config` and `tsconfig`; the fixture has `ui`
- F-13: `jsdom` 29 is a development dependency of `@ship-it-ui/ui`, and vitest's jsdom environment runs inline scripts; `@types/jsdom` is not installed — `packages/ui/package.json:111`; ran: `ls node_modules/@types` → no `jsdom`; ran: `grep runScripts node_modules/vitest/dist/chunks/*.js` → default `"dangerously"`
- F-14: The ui and next test setups stub `window.matchMedia` with `matches: false` for every query when it is missing — `packages/ui/src/test/setup.ts:57`, `packages/next/src/test/setup.ts:24`
- F-15: The model for a media query in a hook: `useSyncExternalStore`, a server snapshot, and no `matchMedia` call when the query is `null` or the function is missing — `packages/ui/src/patterns/Tabs/useMediaQuery.ts:22`
- F-16: `SegmentedControl` spreads its props onto Radix's `RadioGroup.Root`; its items draw focus with a ring only — `packages/ui/src/components/SegmentedControl/SegmentedControl.tsx:79`, `packages/ui/src/components/SegmentedControl/SegmentedControl.tsx:100`
- F-17: `DropdownMenu` exports `DropdownMenuRadioGroup` but no radio item; `MenuCheckboxItem` is the pattern to copy — `packages/ui/src/components/DropdownMenu/index.ts:9`, `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx:227`
- F-18: Dev-only warnings in ui are written `if (process.env.NODE_ENV !== 'production')` — `packages/ui/src/utils/color-override.ts:49`
- F-19: React 19 never runs a `<script>` it creates on the client and warns about it; on hydration it compares the attributes of `<html>` — `node_modules/react-dom/cjs/react-dom-client.development.js:13042`, `node_modules/react-dom/cjs/react-dom-client.development.js:21559`
- F-20: The docs props tables are generated from every `.tsx` under `packages/ui/src` and `packages/next/src`; the sidebar is `content/navigation.ts` — `apps/docs-site/scripts/build-docgen.ts:19`, `apps/docs-site/content/navigation.ts:47`
- F-21: Icons `sun`, `moon` and `monitor` exist — `packages/icons/src/icon-manifest.ts:193`, `packages/icons/src/icon-manifest.ts:155`
- F-22: ui's coverage thresholds are 80% for lines, branches, functions and statements — `packages/ui/vitest.config.ts:18`
- F-23: CI runs typecheck, then test, then build — `.github/workflows/ci.yml:92`, `.github/workflows/ci.yml:95`, `.github/workflows/ci.yml:111`
- F-24: Baseline on `699cfbc` (only `docs/agent` changed since, up to `19fd134`) — ran: `pnpm test:force` → 22/22 tasks, 3,660 tests (ui 2,152; next 25); `pnpm typecheck:force` → 23/23; `pnpm lint` → 23/23; `pnpm build --force` → 12/12; `pnpm format:check` → passes; after a docs build, `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` → 0 and the same for "No props metadata" → 7
- A-1: The library's `defaultMode` is `'dark'`, after the dark-first decision — if wrong: an app that adopts the controller without setting `defaultMode` shows dark on a first visit instead of following the system, and changing the default later changes adopters' behaviour on a patch — settled by: the maintainer at approval (OQ-1)
- A-2: The docs site's first visit stays dark (`defaultMode: 'dark'`) — if wrong: first visitors with a light system see dark, as today — settled by: the maintainer at approval (OQ-2)
- A-3: The build behaves as the design review's scratch build showed: the ESM theme entry re-exports a chunk with no directive and no React, the CJS build inlines a copy into each entry, the root keeps `'use client'`, and the subpath imports in plain Node and in a Next.js server layout — if wrong: there is no React-free entry and the approach changes — settled by: T1 (stops the plan if wrong)
- A-4: React 19 hydrates a document whose `<html>` gained `data-theme` from the inline script without an error when `<html>` and the script carry `suppressHydrationWarning` — if wrong: every adopter of the script path sees a hydration error — settled by: T1, then the T6 test and the development-server check in the Final check (only React's development build reports attribute mismatches)
- A-5: Radix's radio group treats `value=""` as controlled with nothing checked (`undefined` would make it uncontrolled) — if wrong: a click with no controller checks a segment, or a stale choice shows — settled by: T7's tests
- A-6: The storage key rule (a string of letters, digits, `_`, `.`, `:` and `-`, 1 to 100 characters, not starting with `__Host-` or `__Secure-`) fits the keys in use: the docs site's `theme`, next's `ship-it-theme`, and the branded consumer's own key, whose stored values must also be `light`, `dark` or `system` to be kept — if wrong: that app gets a `TypeError`, or its stored choices are ignored, until it migrates them — settled by: the maintainer checks privately that the rule and the values fit; tracked files record only "fits" or "does not fit" (OQ-3)
- A-7: The executing session has Chrome with DevTools emulation; the maintainer has macOS with Safari and Firefox — if wrong: the browser checks in the Final check wait — settled by: the maintainer
- A-8: A branded consumer is a single-page app with a static `index.html` that keeps light, dark and system in localStorage under its own key — if wrong: the set-up the docs lead with (a static `index.html` with a build-time script) does not fit it, though the controller still works on any stack — settled by: the maintainer at approval; its specifics stay in the private notes outside this repository

## Approach

| Option                                                                                                                           | Meets the success criteria? | Effort | Main risk                                                                                                                             | Reversibility                         | Verdict                                                                                |
| -------------------------------------------------------------------------------------------------------------------------------- | --------------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | -------------------------------------------------------------------------------------- |
| A. A framework-free core inside `@ship-it-ui/ui` with a React-free subpath `@ship-it-ui/ui/theme`; React parts in the root entry | All five                    | M      | Where the build puts shared code and the `'use client'` directive (T1)                                                                | Additive; revert the commits          | chosen                                                                                 |
| B. A new package `@ship-it-ui/theme` with no dependencies, React bindings in ui                                                  | All five                    | L      | A new npm name the release token may not be allowed to create; one more package to version                                            | A published name cannot be taken back | rejected: the cost buys nothing, since every consumer is React and already installs ui |
| C. The core in `@ship-it-ui/tokens`, which is already framework-free                                                             | All five                    | M      | A browser runtime inside the build-time token and CLI package; ui would import runtime code from a package it peers for CSS and types | Additive                              | rejected: mixes runtime into the build-time package                                    |

- **Chosen:** A — **deciding factor:** it meets every criterion with no new package, it sits beside `useTheme`, and the subpath gives server code, build scripts and plain pages an entry with no React in it.
- **Builds on:** `useTheme` (F-1), `useMediaQuery` (F-15), next's cookie name and format (F-4), next's second entry and dist check (F-10), `SegmentedControl` (F-16), `MenuCheckboxItem` (F-17), the branded test app (F-11) and the docs props tables (F-20).

### How it works

- **Modes and options.** System resolves to dark unless `matchMedia('(prefers-color-scheme: dark)')` exists and does not match. One options type serves the script and the controller; an app passes one constant to both (FR-1).
- **The attribute.** Both always write `data-theme="light"` or `"dark"` on `<html>`, only when it differs, never removing it, so every reader in F-7 works and nested scopes are untouched.
- **The script.** One deterministic line of ES5 (a CSP hash can be pinned), first in `<head>`: by `<ThemeScript>` in server-rendered HTML, a Vite plugin, or pasted (FR-2).
- **The controller.** One per document on `globalThis`, shared by every copy of the code; inert until `start()`, which applies the stored or default mode and listens to the system (only in system mode), to other tabs (localStorage only) and to outside changes (reflected, not stored); `destroy()` for tests (FR-3 to FR-9).
- **Imports.** Functions only from `@ship-it-ui/ui/theme`; the root adds the React parts and types; `useTheme` delegates (FR-10 to FR-16).
- **Next.js.** `@ship-it-ui/next` is unchanged; an app passes a `storage: 'cookie'` constant to `ThemeScript` and the controller, and renders no server `data-theme`, which React would remove on a refresh once System is chosen.
- **Docs site.** The controller with its readers' key, `theme`, and `defaultMode: 'dark'`; a topbar menu with Light, Dark and System (FR-19).

## Risks and rollback

- **The script and the controller disagree on a case.** Why: The first frame paints one theme, then the controller switches it. Handled by: The parity table (AC-4, T3) and the probe test (AC-1, T2). Seen by: Either test fails.
- **A page's Content-Security-Policy blocks the inline script.** Why: No theme before paint; a flash for light users. Handled by: `nonce` on `ThemeScript` (AC-14); both versions of the script text (local and cookie) are deterministic and pinned (AC-2); the docs show the hash (AC-22). Seen by: A CSP violation in the console.
- **The pre-paint script and the controller are given different options.** Why: The first frame and the running page disagree. Handled by: One constant passed to both in every documented set-up (AC-22); the script records its options and `start()` warns in development when they differ (AC-9). Seen by: The warning.
- **A Next.js layout renders `data-theme` on `<html>` from the server beside the three-mode script.** Why: React removes the attribute on a refresh once System is chosen, and the page falls back to dark. Handled by: The docs say not to render it, and why (AC-22); an edge-case row. Seen by: The Chrome check.
- **Old `useTheme` and the controller both write the attribute.** Why: The controller's state goes stale, or a choice made with `useTheme` is not stored. Handled by: Delegation (AC-17, T8) and outside changes reflected (AC-8, T3). Seen by: The `useTheme` tests.
- **A patch upgrade adds hydration warnings to Next.js apps that adopt nothing.** Why: Console noise from a patch. Handled by: `@ship-it-ui/next` is not changed, and AC-19 pins `ThemeBootstrap`'s output (T9); the controller is opt-in. Seen by: AC-19 fails.
- **The lockfile change for the branded test app pulls in a package not already in the lockfile.** Why: An unreviewed dependency enters the repository. Handled by: T4 adds only `jsdom` and `vite`, both already resolved; its Verify shows no new package resolution and its report holds the diff and `pnpm audit`. Seen by: T4's Verify.
- **The ESM and CJS copies hold two controllers.** Why: Two sources of truth, doubled listeners. Handled by: The `globalThis` registry (AC-9, T3) and the built copies sharing it (AC-12, T4). Seen by: AC-12 fails.
- **`matchMedia` is missing in a consumer's jsdom tests.** Why: A patch breaks consumers' test suites. Handled by: `matchMedia` called only while the mode is system, and only if it exists (AC-6, AC-10). Seen by: AC-6 fails.
- **The React-free entry pulls in React or `'use client'` through a shared chunk, or the root loses `'use client'`.** Why: The subpath fails in a server layout or a Vite config; or every component breaks in Server Components. Handled by: The source guard (AC-3, T2) and the dist check in the branded test app (AC-11, T4). Seen by: Either test fails.
- **The spike's answers are wrong.** Why: The plan rests on them (A-3, A-4). Handled by: T1 stops the plan. Seen by: T1's verdict.
- **Writing `data-theme="dark"` changes something that read "no attribute".** Why: A visible change for adopters. Handled by: F-6 shows the CSS is identical; the boards menu change is noted (V-4, T12); the whole suite (AC-26). Seen by: The suite and the Chrome check.
- **Docs readers lose their stored choice.** Why: A worse first visit after the deploy. Handled by: The same key, `theme` (FR-19). Seen by: The Chrome check.

- **Rollback:** Before the changesets version pull request merges, revert the plan's commits on `next-release` (or hold that pull request). Every addition is opt-in, so an app that adopted nothing is unaffected either way. After `@ship-it-ui/ui` is published, fix forward in a new patch that keeps every export and prop (the additive rule, and the consumer may already use them); if needed, make the controller inert behind the same API, announce any change to the script text in the changeset, and optionally `npm deprecate` the bad version. If the docs site alone must go back after the merge to `main`, revert T10 together with T11's docs-site files, because the `ThemeModeControl` example and the Theme modes page assume the site runs a controller; readers keep their `theme` value, and a reader who chose System is shown dark by the old script.
- **Migration:** N/A — no schema or server data; the docs site keeps its key, whose values are valid modes.

## Specification

### Requirements

- FR-1: The options are `storage` (`'local'` default, or `'cookie'`), `storageKey` (default `'ship-it-theme'`; a string of letters, digits, `_`, `.`, `:` and `-`, 1 to 100 characters, not starting with `__Host-` or `__Secure-` in any case, because the cookie is written without `Secure` and browsers would drop it) and `defaultMode` (default `'dark'`). The modes are exactly `'light'`, `'dark'` and `'system'`. Each option's type and value are checked before anything is built: a bad option (a non-string key such as an object with a `toString`, an array or a number included) throws a `TypeError` that names the option, from both `createThemeController` and `themeScript`. (SC-1)
- FR-2: `themeScript(options)` returns a self-contained ES5 IIFE, wrapped in `try`, that records the resolved options on `window.__shipItThemeScript` (`{ storage, storageKey, defaultMode }`), reads the stored value (each storage read in its own `try`), resolves the mode by the same rules as the controller, and writes `data-theme="light"` or `"dark"` on `<html>` only when the value differs. It writes in only the checked, resolved values, with `<` escaped as `\u003c`. Its output is the same for the same options, under 1,024 characters, and pinned by a test for both storages. (SC-1, SC-4)
- FR-3: `start()` applies the stored mode, or `defaultMode` when nothing valid is stored or storage cannot be read (a throwing getter included), and writes `data-theme="light"` or `"dark"` on `<html>` only when it differs. It never removes the attribute. It does nothing on a second call, and after `stop()` it starts again in full. In development it warns once when `window.__shipItThemeScript` holds options that differ from the controller's. (SC-1)
- FR-4: `setMode(mode)` stores the mode (localStorage under the key, or the cookie `key=mode; path=/; max-age=31536000; samesite=lax`) and applies it. A storage error is swallowed. An invalid mode is ignored with a warning in development. (SC-1)
- FR-5: While the mode is system and the controller is started, however the mode was set (`start()`, `setMode`, another tab), it listens to `matchMedia('(prefers-color-scheme: dark)')` and follows changes live, resolving the current mode; it removes that listener when the mode stops being system or `stop()` runs, and calls `matchMedia` only when the mode is system and the function exists; without it, system resolves to dark. (SC-2, SC-4)
- FR-6: With localStorage, a `storage` event for the key, or with a `null` key (`localStorage.clear()`), applies the new mode without writing storage, and attaches or removes the system listener as FR-5 says. With cookie storage the event changes nothing; the next load reads the cookie. (SC-2)
- FR-7: An outside change of `data-theme` on `<html>` is reflected in `getResolved()` and the snapshot (an absent or unknown value counts as dark) and is never stored. (SC-3)
- FR-8: One controller per document: the hub lives at `globalThis[Symbol.for('@ship-it-ui/theme-controller')]`; a second `createThemeController` returns the first; different options log one `console.warn` in development; every copy of the code (ESM, CJS, root and subpath) finds the same controller; `destroy()` stops it and removes it from the document, so a later `createThemeController` makes a new one (for test suites). (SC-3)
- FR-9: Importing the module touches no browser global. Without `window` and `document`, `createThemeController` returns an inert controller that is not registered, `start` and `setMode` do nothing, `getThemeController()` returns `undefined`, and the snapshot holds `undefined` values. (SC-4)
- FR-10: `@ship-it-ui/ui/theme` exists with `types`, `import` and `require`, and is the only entry that exports `createThemeController`, `getThemeController` and `themeScript`; it and every file it loads contain no `'use client'` and import nothing from `react`; the root entry still starts with `'use client'` and exports the theme types and the React parts. (SC-1, SC-4)
- FR-11: `useThemeMode()` returns `{ mode, resolved, setMode }` from the running controller through `useSyncExternalStore`; the server snapshot and the value before a controller starts hold `undefined`; `setMode` without a controller warns in development and does nothing. (SC-1, SC-4)
- FR-12: `ThemeScript` renders `<script>` with `themeScript(options)` as its content, an optional `nonce` and `suppressHydrationWarning`, for server-rendered HTML. (SC-1, SC-4)
- FR-13: `ThemeModeControl` is a `SegmentedControl` named "Theme" with Light, Dark and System (labels replaceable); its value is `mode ?? ''`, choosing an option calls `setMode` and then `onModeChange`. (SC-1)
- FR-14: `MenuRadioItem` is a dropdown menu radio item with a check indicator, built like `MenuCheckboxItem`. (SC-5)
- FR-15: `useTheme().setTheme` and `toggle` call the running controller's `setMode` when a controller exists; without one they behave exactly as before. Its return type and `Theme` are unchanged. (SC-3)
- FR-16: `useTheme` sets its internal flag only when its own write will queue a mutation, so an outside change after `setTheme('dark')` on a page with no attribute is seen. (SC-3)
- FR-17: `@ship-it-ui/next`'s code does not change: `ThemeBootstrap` renders exactly today's markup, pinned by a test, and `buildBootstrapScript`, `parseThemeCookie`, `getThemeFromCookies`, `readThemeCookie`, `writeThemeCookie` and `ThemeToggle`'s API stay as they are. (SC-3)
- FR-18: `ThemeToggle` works through a running controller with cookie storage (through `useTheme`, FR-15), with no change to its code. (SC-1, SC-3)
- FR-19: The docs site renders `ThemeScript` with `{ storageKey: 'theme', defaultMode: 'dark' }` in `<head>`, starts the controller with the same options from the root layout, and shows a topbar menu with Light, Dark and System radio items; its own inline script and `ThemeToggle` are removed. (SC-5)
- FR-20: The docs have a "Theme modes" page (functions from `@ship-it-ui/ui/theme`, components from the root; one options constant for script and controller; a static page loading the controller from its bundle; Vite with the plugin the branded test app runs; react-router framework mode; Next.js with `ThemeScript`, cookie storage and no server-rendered `data-theme`; CSP nonce and hash; `suppressHydrationWarning`; mixing with `useTheme`; moving a stored choice; `destroy()` in tests; cross-tab behaviour; a `theme-color` recipe; out of scope), a `ThemeModeControl` page, a Next.js page section, a DropdownMenu radio-items example, two sidebar entries, and pointers from the Theming page and the ui README. (SC-5)
- FR-21: A patch changeset for `@ship-it-ui/ui` says what a consumer can now do, where the functions and components are imported from, that a running controller writes `data-theme="dark"`, that the script's text is new (and that a change to it will be announced, for CSP hashes), that `destroy()` is for tests, and that the `useTheme` bug is fixed. `@ship-it-ui/next` gets no changeset. (SC-3)
- FR-22: In forced colours, a checked `SegmentedControl` item is drawn in the system highlight colours, a focused one shows an outline, and a highlighted dropdown menu item (every item kind, including `MenuRadioItem`) shows an outline; outside forced colours nothing changes. (SC-6)

### Acceptance criteria

- AC-1 (FR-2, SC-1): In a fresh JSDOM page with `runScripts: 'dangerously'`, `themeScript(options)` in `<head>` and a probe script as the first child of `<body>` that records `data-theme`: the probe reads `light` for a stored `light`; `dark` for a stored `system` with `matchMedia` matching dark; `light` for a stored `system` with it not matching; `dark` with nothing stored and the default; `light` for a `light` cookie with cookie storage; and `null` in a control page without the script — verify: `packages/ui/src/theme/script.acceptance.test.ts`
- AC-2 (FR-1, FR-2): `themeScript()` returns the same text on two calls and for equal options given in another key order; `themeScript()` and `themeScript({ storage: 'cookie' })` each equal a pinned literal; the output for `{ storage: 'cookie', storageKey: 'k'.repeat(100), defaultMode: 'system' }` is under 1,024 characters; it contains no `=>`, backtick, `let ` or `const `; `storageKey` values `''`, `'a</script>'`, 101 characters, `'__Host-x'`, `'__secure-x'`, `{ toString: () => 'ok' }`, `['ok']` and `42`, an unknown `storage` and an unknown `defaultMode` each throw a `TypeError`; run with `new Function` in the test document it sets `window.__shipItThemeScript` to the resolved options and resolves stored, unknown, throwing-storage, throwing-getter and system cases as AC-4's table says — verify: `packages/ui/src/theme/script.test.ts` and `packages/ui/src/theme/rules.test.ts`
- AC-3 (FR-10): No non-test file under `packages/ui/src/theme/` imports `react` or contains `'use client'`; the test fails when `import 'react';` is added to `packages/ui/src/theme/script.ts` (shown once in T2's report) — verify: `packages/ui/src/theme/no-react.test.ts`
- AC-4 (FR-2, FR-3, FR-5): For storage local and cookie, × stored value absent, `light`, `dark`, `system`, `blue`, `''`, a throwing getter (`window.localStorage` for local, `document.cookie` for cookie) and, for local, a `getItem` that throws, × `matchMedia` missing, matching dark, not matching, × `defaultMode` light, dark, system, the attribute the script writes equals the attribute `start()` writes and `getResolved()`; the test asserts the number of cases (135: 72 local, 63 cookie) — verify: `packages/ui/src/theme/parity.test.ts`
- AC-5 (FR-1, FR-3, FR-4): `createThemeController` with each bad option from AC-2 (a key of `''`, `'__Host-x'`, `{ toString }` or `42`, an unknown `storage`, an unknown `defaultMode`) throws a `TypeError` naming the option and registers nothing (`getThemeController()` stays `undefined`); `start()` applies the stored mode, the default when nothing, an unknown value, a throwing `getItem` or a throwing `localStorage` or `document.cookie` getter (and neither `start()` nor `setMode` throws then); `setMode` writes `localStorage[key]` or the cookie in the stated format, writes `light` or `dark` and never removes the attribute; a `MutationObserver` sees no record when the attribute already holds the value; subscribers are called once per change and still after `stop()` then `start()`; `getSnapshot()` returns the same object while nothing changed; the snapshot is empty before `start()` or `setMode()`, and `getServerThemeSnapshot()` stays empty while a started controller holds `light`; `setMode('blue' as never)` changes nothing and warns; `start()` twice attaches one set of listeners; after `start()`, `stop()`, `start()` there is one storage listener and one observer, and a `storage` event and an outside change are both applied — verify: `packages/ui/src/theme/controller.test.ts`
- AC-6 (FR-5, FR-9): A fresh `vi.fn` assigned to `window.matchMedia` is not called while the mode is light or dark (after `start()` and after `setMode`); while it is system a `change` event flips `getResolved()` and the attribute; switching away from system, or `stop()`, removes the listener; in system mode, `start()`, `stop()`, `start()` leaves one change listener that still flips the attribute; with `window.matchMedia` undefined, system resolves to dark without throwing — verify: `packages/ui/src/theme/controller.test.ts`
- AC-7 (FR-6, FR-5): A `storage` event for the key with a new value applies it without a `setItem` call; a `storage` event with `key: null` after `localStorage.clear()` applies the default; an event for another key changes nothing; with cookie storage a `storage` event changes nothing; a `storage` event to `system` followed by a media `change` flips `getResolved()` and the attribute, and a later `storage` event to `light` removes the media listener — verify: `packages/ui/src/theme/controller.test.ts`
- AC-8 (FR-7): With mode dark, an outside `setAttribute('data-theme', 'light')` makes `getResolved()` `light`, leaves `getMode()` `dark` and storage unchanged, and notifies subscribers; an outside `removeAttribute` gives `dark`; with mode system and the system preferring dark, an outside `light` is reflected until a media `change`, which resolves from the mode again; a `<div data-theme="light">` in the body keeps its attribute through `start()`, `setMode('dark')`, a `storage` event and a system change — verify: `packages/ui/src/theme/controller.test.ts`
- AC-9 (FR-8, FR-3): A second `createThemeController` returns the same object; with different options `console.warn` is called once and the first options are kept; with equal options it is not called; `getThemeController()` returns the controller; after `destroy()`, `getThemeController()` is `undefined`, the listeners are gone and a new `createThemeController` returns a new object; `start()` warns once in development when `window.__shipItThemeScript` holds other options, and stays silent when they are equal or the global is absent — verify: `packages/ui/src/theme/controller.test.ts`
- AC-10 (FR-9): In the `node` environment the module imports without error, `createThemeController()` returns a controller whose `start`, `stop` and `setMode` do not throw, `createThemeController({ storageKey: 42 as never })` throws a `TypeError`, `getThemeController()` is `undefined`, the snapshot holds `undefined` values and `themeScript()` returns a string — verify: `packages/ui/src/theme/controller.server.test.ts`
- AC-11 (FR-10): In the branded test app, built `@ship-it-ui/ui/theme` imports in Node as ESM and as CJS and `themeScript()` returns the same string from both; the built `theme.js`, `theme.cjs` and every relative file they load contain no `'use client'` and import nothing from `react`; the built root `index.js` and `index.cjs` start with `'use client'`, and the CJS root exports no `createThemeController`, `getThemeController` or `themeScript`; `exports['./theme']` has `types`, `import` and `require`; the test fails once `import 'react';` is added to `packages/ui/src/theme/controller.ts` and ui is rebuilt (shown once in T4's report) — verify: `apps/branded-fixture/theme.test.ts`
- AC-12 (FR-8, FR-10): In the branded test app under jsdom, a controller created through the ESM subpath is the one `getThemeController()` returns through the CJS subpath, a `setMode` through one copy writes the attribute and storage, and a component rendered with the CJS root's `useThemeMode` (through CJS `react` and `react-dom/client`) shows the mode set through the ESM copy — verify: `apps/branded-fixture/theme-copies.test.ts`
- AC-13 (FR-11): `renderToString` of a component that shows `useThemeMode()`, run while a started controller holds `light`, renders the `undefined` state; with a started controller the mounted hook shows its mode and resolved theme; a controller created and started after mount is picked up; `setMode` updates two components at once; without a controller `setMode` warns and changes nothing — verify: `packages/ui/src/hooks/useThemeMode.test.tsx`
- AC-14 (FR-12): `renderToStaticMarkup(<ThemeScript storageKey="k" defaultMode="system" nonce="abc" />)` equals `<script nonce="abc">` + `themeScript({ storageKey: 'k', defaultMode: 'system' })` + `</script>`; without `nonce` there is no `nonce` attribute; a bad `storageKey` throws; and, as T1's findings allow, hydrating a server-rendered document whose script changed `<html>` logs no error with `suppressHydrationWarning` on `<html>` and logs one without it — verify: `packages/ui/src/components/ThemeScript/ThemeScript.test.tsx`
- AC-15 (FR-13): The control is a radio group named "Theme" with radios Light, Dark and System; with no controller none is checked, and clicking Light checks nothing and warns; `renderToString` while a started controller holds `system` shows none checked; with a started controller holding `system`, System is checked; a controller created and started after mount checks System with no controlled-to-uncontrolled warning; choosing Light writes `data-theme="light"` and the stored value and calls `onModeChange('light')`; `labels` replaces the names; axe finds no violation — verify: `packages/ui/src/components/ThemeModeControl/ThemeModeControl.test.tsx`
- AC-16 (FR-14): Inside a `DropdownMenuRadioGroup` with value `b`, items are `menuitemradio`, `b` is checked and the others are not; choosing `a` calls `onValueChange('a')`; axe finds no violation while the menu is open — verify: `packages/ui/src/components/DropdownMenu/DropdownMenu.test.tsx`
- AC-17 (FR-15): With no controller, `setTheme('light')` writes `light` and `setTheme('dark')` removes the attribute (as today); with a started controller, `setTheme('light')` stores `light` and writes it, `toggle()` then writes `data-theme="dark"` and stores `dark`, and the hook's `theme` follows; no act() warning is logged — verify: `packages/ui/src/hooks/useTheme.test.tsx`
- AC-18 (FR-16): On a page with no `data-theme`, after `setTheme('dark')` an outside `setAttribute('data-theme', 'light')` makes `theme` `light`; this test fails on the code at `19fd134` (shown in T8's report) — verify: `packages/ui/src/hooks/useTheme.test.tsx`
- AC-19 (FR-17): `renderToStaticMarkup(<ThemeBootstrap />)` and `buildBootstrapScript()` equal literals captured from the code at `19fd134`, and no non-test file under `packages/next/src` differs from `19fd134` — verify: `packages/next/src/ThemeBootstrap.test.tsx` and `git diff 19fd134 --stat -- packages/next/src ':(exclude)packages/next/src/*.test.ts' ':(exclude)packages/next/src/*.test.tsx'` → prints nothing
- AC-20 (FR-18): With a controller created through `@ship-it-ui/ui/theme` with `storage: 'cookie'` and started, clicking `ThemeToggle` makes the controller's mode `light` and writes the cookie `ship-it-theme=light` and the attribute `light` — verify: `packages/next/src/ThemeToggle.test.tsx`
- AC-21 (FR-19): The built docs home page contains `themeScript({ storageKey: 'theme', defaultMode: 'dark' })` exactly and no `localStorage.getItem('theme')`; the old toggle file is gone and the topbar does not mention it; the menu file uses `MenuRadioItem` — verify: the commands in T10's Verify
- AC-22 (FR-20): The built site has the two new pages; "Unknown example" appears on 0 pages and "No props metadata" on 7, as before; the `ThemeModeControl` page has "Props for ThemeModeControl" and the Theme modes page has "Props for ThemeScript"; the sidebar has both entries; the Theme modes page source holds the Vite plugin text from `apps/branded-fixture/theme-vite.test.ts`, `storage: 'cookie'`, `destroy()` and `suppressHydrationWarning` — verify: the commands in T11's Verify
- AC-23 (FR-21): `.changeset/ui-theme-controller.md` names `'@ship-it-ui/ui': patch` and mentions `@ship-it-ui/ui/theme`, `data-theme="dark"`, `Content-Security-Policy`, `useTheme`, `destroy()` and "forced colours"; the only changeset added since `19fd134` is that one (`{ git diff --name-only 19fd134 -- .changeset; git ls-files -o --exclude-standard .changeset; } | sort -u` → prints exactly `.changeset/ui-theme-controller.md`); `pnpm changeset status` shows no minor or major bump (a guard only: it already passed before this work) — verify: the commands in T12's Verify
- AC-24 (SC-1, SC-2, SC-5): The browser check on the Final check line passes: the three modes from the menu, a reload keeps the choice, System follows an emulated system change, a second tab follows, no wrong first frame, no React #418 in production, and on the development server no hydration warning (with the negative control) — verify: the executing session, on the Final check line
- AC-25 (SC-2): A real macOS appearance switch with System chosen, and the AC-24 checks in Safari and Firefox — verify: the maintainer, on the Final check line
- AC-26 (SC-3, SC-4): The whole suite, typecheck, lint, build and format pass on the finished branch, with more tests than the baseline and no existing test edited except as the cards say — verify: the Final check commands
- AC-27 (FR-10, SC-1): In the branded test app, Vite's `build()` with the plugin exactly as the docs show it (`transformIndexHtml` returning `[{ tag: 'script', children: themeScript(theme), injectTo: 'head-prepend' }]`, `themeScript` imported from `@ship-it-ui/ui/theme`) turns a sample `index.html` into one whose first child of `<head>` is `<script>` holding exactly `themeScript(theme)` — verify: `apps/branded-fixture/theme-vite.test.ts`
- AC-28 (FR-22, SC-6): `SegmentedControl.test.tsx` and `DropdownMenu.test.tsx` assert, as literal class strings, `forced-colors:data-[state=checked]:bg-[Highlight]`, `forced-colors:data-[state=checked]:text-[HighlightText]`, `forced-colors:data-[state=checked]:forced-color-adjust-none` and `focus-visible:outline-hidden` on an item, and `data-[highlighted]:outline-hidden` with `data-[highlighted]:-outline-offset-2` on each menu item kind; each test fails when its class is removed; the built docs CSS holds the checked-segment rule (`cat apps/docs-site/out/_next/static/chunks/*.css | grep -oF 'bg-\[Highlight\]' | wc -l` → 1 or more; corrected 2026-12-15 during T13: Next 16 writes the CSS under `_next/static/chunks/`, not `_next/static/css/`, and the minified CSS is one line, so `grep -c` cannot show a rise); and in Chrome with forced colours emulated (light and dark system schemes) the checked segment and the focused segment are visible on the docs page.

### Non-functional targets

- The script is under 1,024 characters for any valid options (the design's limit: it is inlined into every page) — AC-2.
- No runtime dependency is added to any published package (a constraint) — only T4 edits a `package.json`, and only the private app's development dependencies and ui's `exports`.

### Interfaces and data shapes

The public API. `@ship-it-ui/ui/theme` exports the types and the three functions; it is the only entry that exports the functions (a function imported from the `'use client'` root into a Next.js server component would be a client reference that throws). The root `@ship-it-ui/ui` re-exports the types (not `Theme`, which it already exports from `useTheme`) and adds the React parts.

```ts
// packages/ui/src/theme/types.ts
export type Theme = 'dark' | 'light';
export type ThemeMode = Theme | 'system';
export type ThemeStorage = 'local' | 'cookie';

export interface ThemeControllerOptions {
  /** Where the chosen mode is kept: 'local' (localStorage, the default) or 'cookie' (also sent to a server). */
  storage?: ThemeStorage;
  /**
   * The localStorage key or the cookie name. Default 'ship-it-theme', the cookie name
   * @ship-it-ui/next reads. Letters, digits, '_', '.', ':' and '-', 1 to 100 characters.
   * Not starting with `__Host-` or `__Secure-` (the cookie is written without `Secure`).
   */
  storageKey?: string;
  /** The mode used when nothing valid is stored. Default 'dark'. */
  defaultMode?: ThemeMode;
}

export interface ThemeSnapshot {
  /** The chosen mode. `undefined` on the server and until the controller has started or a mode was set. */
  readonly mode: ThemeMode | undefined;
  /** The theme on <html>: 'light' or 'dark'. `undefined` when `mode` is. */
  readonly resolved: Theme | undefined;
}

export interface ThemeController {
  /** The options it was created with, defaults filled in. */
  readonly options: Readonly<Required<ThemeControllerOptions>>;
  /** Apply the stored or default mode and start listening. A second call does nothing. Does nothing on the server. */
  start(): void;
  /** Remove the DOM observer and the storage and media listeners. Subscribers, the attribute and the snapshot stay. */
  stop(): void;
  getMode(): ThemeMode | undefined;
  getResolved(): Theme | undefined;
  /** The same object until the mode or the resolved theme changes. */
  getSnapshot(): ThemeSnapshot;
  /** Store the mode and apply it. */
  setMode(mode: ThemeMode): void;
  /** Called after each change of the snapshot. Returns a function that unsubscribes. */
  subscribe(listener: () => void): () => void;
  /** Stop, and remove this controller from the document so a later createThemeController makes a new one. For test suites. */
  destroy(): void;
}

// packages/ui/src/theme/script.ts
export function themeScript(options?: ThemeControllerOptions): string;

// packages/ui/src/theme/controller.ts
export function createThemeController(options?: ThemeControllerOptions): ThemeController;
export function getThemeController(): ThemeController | undefined;
```

React, from `@ship-it-ui/ui` only:

```ts
// packages/ui/src/hooks/useThemeMode.ts
export interface UseThemeModeResult {
  mode: ThemeMode | undefined;
  resolved: Theme | undefined;
  setMode: (mode: ThemeMode) => void;
}
export function useThemeMode(): UseThemeModeResult;

// packages/ui/src/components/ThemeScript/ThemeScript.tsx
export interface ThemeScriptProps extends ThemeControllerOptions {
  /** The nonce your Content-Security-Policy allows inline scripts by. */
  nonce?: string;
}
export function ThemeScript(props: ThemeScriptProps): JSX.Element;

// packages/ui/src/components/ThemeModeControl/ThemeModeControl.tsx
export interface ThemeModeControlLabels {
  light: string; // "Light"
  dark: string; // "Dark"
  system: string; // "System"
}
export interface ThemeModeControlProps extends Omit<
  SegmentedControlProps,
  'options' | 'value' | 'defaultValue' | 'onValueChange'
> {
  /** Replace the option names. */
  labels?: Partial<ThemeModeControlLabels>;
  /** Called after a mode the user chose has been stored and applied. */
  onModeChange?: (mode: ThemeMode) => void;
}
export const ThemeModeControl: ForwardRefExoticComponent<
  ThemeModeControlProps & RefAttributes<HTMLDivElement>
>;

// packages/ui/src/components/DropdownMenu/DropdownMenu.tsx
export type MenuRadioItemProps = RadixMenu.DropdownMenuRadioItemProps;
export const MenuRadioItem: ForwardRefExoticComponent<
  MenuRadioItemProps & RefAttributes<HTMLDivElement>
>;

// packages/ui/src/hooks/useTheme.ts — unchanged signature; `Theme` now re-exported from ../theme/types
export function useTheme(): { theme: Theme; setTheme: (next: Theme) => void; toggle: () => void };
```

`@ship-it-ui/next`: no change.

Internal (exported from their modules for the hook and the tests, from no entry): in `rules.ts` the constants `THEME_ATTRIBUTE`, `PREFERS_DARK_QUERY`, `THEME_COOKIE_ATTRIBUTES`, `SCRIPT_OPTIONS_GLOBAL` and `DEFAULT_THEME_OPTIONS`, and `resolveThemeOptions`, `themeOptionsEqual`, `parseThemeMode`, `resolveTheme`, `readCookieValue`, `isDevelopment`; in `controller.ts` `subscribeThemeStore`, `getThemeStoreSnapshot`, `getServerThemeSnapshot`.

Stored data: localStorage `storageKey` → `light`, `dark` or `system`; or the cookie `storageKey=<mode>; path=/; max-age=31536000; samesite=lax`, the format `@ship-it-ui/next` already writes. The script also sets `window.__shipItThemeScript` to the options it was built with (no DOM attribute, so nothing to hydrate).

### Edge cases

Each line: case → expected behaviour (covered by).

- Nothing stored, an empty string, or an unknown value such as `blue` → `defaultMode` (AC-4, AC-5).
- Storage throws on read or write (blocked, private mode, a sandboxed frame where the `localStorage` or `document.cookie` getter itself throws) → Read gives the default; a write is skipped; nothing throws (AC-4, AC-5).
- No `matchMedia` (jsdom, an old engine) → System resolves to dark; nothing throws; `matchMedia` is never called unless the mode is system (AC-6, AC-10).
- Server, or no `window` → Importing touches nothing; the controller is inert and unregistered; `useThemeMode` returns `undefined` values (AC-10, AC-13).
- Two `createThemeController` calls with different options → The first wins; one warning in development; equal options give no warning (AC-9).
- An outside change of `data-theme` on `<html>` (old code, a test, a parent app) → Reflected in `getResolved()`; mode and storage unchanged; while the mode is system, the next system change resolves from the mode again (AC-8).
- `localStorage.clear()` in another tab → The default mode is applied (AC-7).
- Cookie storage, a choice made in another tab → Taken on the next load, not live (stated in the docs) (AC-7, AC-22).
- A Content-Security-Policy with nonces → `nonce` on `ThemeScript` (AC-14).
- A Content-Security-Policy with hashes → The script text is the same for the same options and pinned by a test for both storages; the docs show how to compute the hash (AC-2, AC-22).
- `<html>` gains `data-theme` before React hydrates → `suppressHydrationWarning` on `<html>` (the docs require it) and on the script (the component sets it); checked on the development server, the only build that reports it (AC-14, AC-24).
- Old `useTheme` in the same app as the controller → `setTheme` and `toggle` go through the controller and are stored (AC-17).
- `useTheme().setTheme('dark')` on a page with no attribute, then an outside change → The change is seen (F-3 fixed) (AC-18).
- `<ThemeScript>` rendered on the client (a single-page app renders it) → It never runs and React warns (F-19); the JSDoc and the docs say it is for server-rendered HTML only (AC-22).
- A bad `storageKey` (a non-string with a `toString`, an array, a number, or a `__Host-` or `__Secure-` name), `storage` or `defaultMode` → `TypeError` from the controller and from the script, before any script text is built (AC-2, AC-5).
- `setMode` with an invalid value from untyped code → Ignored, with a warning in development (AC-5).
- `start()` twice, or React StrictMode's start, stop, start → One set of listeners, all working after the restart (AC-5, AC-6).
- A Next.js app with the cookie `system` and the old `ThemeBootstrap` → The old script ignores `system` and leaves dark; the docs say to render `ThemeScript` with cookie storage instead (AC-22).
- A Next.js root layout renders `data-theme` on `<html>` from the server beside the three-mode script → React owns the prop: after a refresh with System chosen it removes the attribute and the page falls back to dark. The docs say not to pass it; the old `ThemeBootstrap` set-up, whose cookie only holds light or dark, may (AC-22).
- The pre-paint script and the controller are given different options → The script records its options; `start()` warns once in development (AC-9).
- An app adopts the controller with a new key, or its old stored values are not `light`, `dark` or `system` → Users' stored choice is ignored; the docs say to pass the existing key, or give a migration to run before `start()` (AC-22).
- A consumer's test suite needs a fresh controller per test → `destroy()` (AC-9).
- Nested `data-theme` scopes → Untouched: the controller writes `<html>` only (AC-8).
- Two versions of `@ship-it-ui/ui` on one page → out of scope: an app needs one copy of ui already.

## Verification

- **Setup:** Node 24 (`.nvmrc`) and pnpm 9.12.0; `pnpm install --frozen-lockfile`.
- **Commands:** test `pnpm test:force` · typecheck `pnpm typecheck:force` · lint `pnpm lint` · build `pnpm build --force` · format `pnpm format:check` — defined in the root `package.json` and `turbo.json`, run by `.github/workflows/ci.yml`. One package: `pnpm exec turbo run test --filter=<name>`.
- **Baseline:** F-24 (3,660 tests in 22 test tasks; typecheck 23/23; lint 23/23; build 12/12; format passes; the docs build shows "Unknown example" on 0 pages and "No props metadata" on 7).
- **Final check:** the criteria and their checks: SC-1 by AC-1, AC-2, AC-4, AC-5, AC-11, AC-13 to AC-15, AC-24 and AC-27; SC-2 by AC-6, AC-7, AC-24 and AC-25; SC-3 by AC-8, AC-9, AC-12, AC-17 to AC-20, AC-23 and AC-26; SC-4 by AC-3, AC-10, AC-11, AC-13, AC-14 and AC-26; SC-5 by AC-16, AC-21, AC-22 and AC-24; SC-6 by AC-28 (its Chrome half by the executing session, with forced colours emulated under a light and a dark system scheme).
  - The whole suite (AC-26), by the executing session on the finished branch: `pnpm install --frozen-lockfile`, `pnpm test:force`, `pnpm typecheck:force`, `pnpm lint`, `pnpm build --force` and `pnpm format:check` all pass; the test count is above 3,660; `git diff 19fd134 --stat -- '*.test.ts' '*.test.tsx'` lists only the test files the cards name.
  - The browser check (AC-24), by the executing session in Chrome, on the built site served from `apps/docs-site/out` (`python3 -m http.server 4173 --bind 127.0.0.1` in that folder): the topbar menu's Light, Dark and System each change the page and the checked item follows; a reload keeps the choice (`localStorage.theme` holds it); with System chosen, emulating `prefers-color-scheme` in DevTools (Rendering) switches the page without a reload; a second tab follows a change in the first; with `light` stored, a reload recorded in the Performance panel (screenshots, 6× CPU slowdown) shows no dark frame; no React #418 in the console after a fresh load in each mode (production reports no attribute mismatch); on the development server (`pnpm --filter docs-site dev`), fresh loads with nothing and with `light` stored log no hydration warning, while a load with `suppressHydrationWarning` removed from `<html>` logs "A tree hydrated but some attributes" (then restore it); the `/components/theme-mode-control/` example drives the whole site; a `light` value set under `theme` before the first load (as an old-site reader has) is honoured.
  - The real system and other browsers (AC-25), by the maintainer: with System chosen, switching macOS between Light and Dark appearance switches the open docs site; the AC-24 checks pass in Safari and Firefox; CI passes on the pull request.
  - Before any push, by the executing session: `git log -p origin/next-release..HEAD | grep -i -c -f .private/private-names.txt` → prints 0.

## Tasks

### Conventions for every task

- Every card after T1 starts by reading `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md`, the spike's results. Where it records a configuration or a test recipe for your card, use it; where it contradicts your card, stop and report.
- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root.
- Tests need built dependencies. `pnpm exec turbo run test --filter=<name>` builds them first. Before running `vitest` directly in a fresh checkout, run `pnpm exec turbo run build --filter=<package>^...` (for example `--filter=@ship-it-ui/ui^...`). Turbo builds a package's dependencies before its tests, not the package itself: a test that reads `packages/ui/dist` belongs in `apps/branded-fixture`, which runs after ui is built.
- Workspace packages resolve from the app or package that depends on them, not from the repository root. To import `@ship-it-ui/ui` in a one-off `node` command, run it inside `apps/branded-fixture` or `apps/docs-site`.
- This repository is public. Do not name any consumer or product outside this repository in code, comments, tests, docs, changesets or commit messages. Say "a branded consumer".
- Commit messages follow the existing style, `type(scope): summary` (for example `feat(ui): ...`, `fix(ui): ...`, `feat(next): ...`, `docs: ...`), and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- Only T12 adds files under `.changeset/`. No other task adds or edits a changeset.
- No new runtime dependency anywhere. Only T4 changes a `package.json` (ui's `exports`; two development dependencies of `apps/branded-fixture`) and `pnpm-lock.yaml`. In `packages/next` and `apps/docs-site`, import ui only from `@ship-it-ui/ui` or `@ship-it-ui/ui/theme`, never from a path inside it.
- Files under `packages/ui/src/theme/` import nothing from `react`, carry no `'use client'`, import nothing from outside that folder, and touch no browser global (`window`, `document`, `localStorage`, `matchMedia`) at module scope: Node imports them. From T2 on, `packages/ui/src/theme/no-react.test.ts` enforces the first two; if it fails on your code, change your code.
- `'use client';` is the first line of a file that uses a hook, a context or an event handler; pure files carry none ([ssr-rsc-support-strategy](../decisions/ssr-rsc-support-strategy.md)).
- Never read `document`, `window` or storage in render or in a `useState` initializer ([hydration-theme-mismatch](../scars/hydration-theme-mismatch.md)). Browser state reaches React through `useSyncExternalStore` with a server snapshot.
- Call `window.matchMedia` only when the mode is `system`, and only after checking it is a function ([jsdom-has-no-matchmedia](../scars/jsdom-has-no-matchmedia.md)). The ui and next test setups stub it with `matches: false` for every query (`packages/ui/src/test/setup.ts:57`): in those tests System resolves to light unless your test installs its own mock. To mock it, assign a fresh `vi.fn` to `window.matchMedia`, keep the setup's value and assign it back in `afterEach`, as `packages/ui/src/patterns/Tabs/Tabs.test.tsx` does near line 114. Do not use `vi.stubGlobal('matchMedia', …)`, which throws here (the setup's property cannot be redefined), or `vi.spyOn(window, 'matchMedia')`, which returns the setup's shared mock with earlier calls still recorded. Do not edit the setup files.
- Development-only warnings use `isDevelopment()` from `packages/ui/src/theme/rules.ts` (from T2 on): it returns `process.env.NODE_ENV !== 'production'` inside a `try`, and `false` when `process` does not exist (a plain page with no bundler).
- Remove or rename no export, prop or prop value. Every new prop is optional. Give each new prop a JSDoc comment: the docs site builds its props tables from them.
- Components: `forwardRef` on a component that renders one element a ref can point at; a `displayName`; `className` merged with `cn`; semantic token classes only. Text sizes are type-scale utilities (`text-body-sm` 12px, `text-body` 13px and so on), never `text-[12px]`. Use logical properties (`ps-`, `pe-`, `ms-`, `start-`, `end-`), never `pl-`, `left-` and the like. A control drawn with `outline-none` and a `focus-visible:ring-*` ring also takes `focus-visible:outline-hidden` ([a-shadow-focus-ring-vanishes-in-forced-colours](../scars/a-shadow-focus-ring-vanishes-in-forced-colours.md)).
- `verbatimModuleSyntax` is on: import types with `import type`. `noUncheckedIndexedAccess` is on.
- Tests use vitest with explicit imports (`import { afterEach, describe, expect, it, vi } from 'vitest'`), React Testing Library, `userEvent`, and `vitest-axe` (`expect(await axe(container)).toHaveNoViolations()`; while a portalled menu is open, `axe(document.body, { rules: { region: { enabled: false } } })`). Write the new tests first, run them against the unchanged code, and record in your report which fail. Then implement.
- For each behaviour you add, break the code for one run after the test passes, see the test fail, restore the code, and list in your report what you broke. Assert names with `getByRole(role, { name })` or `toHaveAccessibleName`. A test that something is absent is paired with one that shows it present under the other condition.
- A test that creates a controller cleans up in `afterEach`, in this order: React Testing Library's `cleanup()` (so no component still listens), then `getThemeController()?.destroy()` (from T3 on), then `localStorage.clear()`, the cookie expired (`document.cookie = '<key>=; path=/; max-age=0'`), `data-theme` removed from `<html>`, `window.__shipItThemeScript` deleted, and `matchMedia` restored.
- The theme functions (`createThemeController`, `getThemeController`, `themeScript`) are imported only from `@ship-it-ui/ui/theme` (inside `packages/ui`, from `src/theme/`); the root `@ship-it-ui/ui` exports the theme types, the hooks and the components.
- `MutationObserver` callbacks run as microtasks: after an outside change of the attribute, `await act(async () => {})` (or `await Promise.resolve()` outside React) before asserting.
- A docs example is a file under `apps/docs-site/examples/<name>/` that default-exports a component named `Example`; a file with a hook or an event handler starts with `'use client';`. A page shows it with `<LivePreview example="<name>/<file>" />`, a props table with `<PropsTable component="<DisplayName>" />`, and ends with `<EditOnGithub source="<the page's path>" />`. Only T11 edits `apps/docs-site/content/navigation.ts`.
- The docs site reads `@ship-it-ui/ui` from its built output. Build it through turbo (`pnpm exec turbo run build --filter=docs-site`), which builds ui first. After a docs build, `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` must print 0 and the same for "No props metadata" must print 7 ([docs-page-styles-and-broken-examples-pass-the-build](../scars/docs-page-styles-and-broken-examples-pass-the-build.md)). Run `pnpm --filter docs-site run generate` before reading anything under `apps/docs-site/.generated/` ([docs-props-data-is-stale-after-a-cached-build](../scars/docs-props-data-is-stale-after-a-cached-build.md)).
- Format what you touch: `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it; do not edit it.
- Do not edit `docs/agent/MANIFEST.md`, anything under `.private/`, or files outside your card. Never run `git add -A` or `git add .`; stage by path. Never run `git stash`: to set a change aside, write it to a patch file outside the repository (`git diff -- <files> > "$TMPDIR/<task>.patch"`, `git checkout -- <files>`, and later `git apply`) ([git-stash-is-shared-by-every-worktree](../scars/git-stash-is-shared-by-every-worktree.md)).

### T1 — Spike: the subpath build, Node and server imports, hydration, and shared copies

- **Depends on:** none
- **Covers:** none — enabling: the spike's findings file (A-3, A-4) that T2 to T12 read before they start; it stops the plan if the approach cannot work
- **Files:** `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` (new)
- **Do:** This is a spike. It answers four questions before anything is built, writes the answers to `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md`, and leaves every other file in the repository as it found it. Your changes to other files are temporary experiments.

  **What the plan will build.** A React-free subpath `@ship-it-ui/ui/theme`, a second tsup entry from a new file src/theme.ts in packages/ui (beside `packages/ui/src/index.ts` in `packages/ui/tsup.config.ts`, line 5), exporting `themeScript(options)` (the text of an inline script that sets `data-theme` on `<html>` before paint) and `createThemeController(options)` (one per document, kept at `globalThis[Symbol.for('@ship-it-ui/theme-controller')]`). The root's hooks and a `ThemeScript` component (rendered with `suppressHydrationWarning`) import the same code. The subpath must carry no `'use client'` and no `react` import; the built root (index.js and index.cjs in packages/ui/dist) must keep `'use client'` on its first line.

  **Q1 — Does a second entry build free of React and of the directive, without changing the root entry?** Make these temporary edits. In `packages/ui/tsup.config.ts`, set `entry: ['src/index.ts', 'src/theme.ts']`. Create a temporary folder src/theme in packages/ui holding a stub module:

  ```ts
  // packages/ui/src/theme/stub.ts (temporary)
  const KEY = Symbol.for('@ship-it-ui/theme-controller');
  export function themeScript(): string {
    return '/*ship-it-theme-stub*/';
  }
  export function createThemeController(): object {
    const slot = globalThis as Record<symbol, unknown>;
    slot[KEY] ??= { created: Date.now() };
    return slot[KEY] as object;
  }
  export function getThemeController(): object | undefined {
    return (globalThis as Record<symbol, unknown>)[KEY] as object | undefined;
  }
  ```

  and a temporary packages/ui/src/theme.ts that re-exports the three functions from `./theme/stub`. Add `export { createThemeController, getThemeController, themeScript } from './theme';` to `packages/ui/src/index.ts` for the spike only, so the code is shared by both entries as the root's hooks will share it. In `packages/ui/package.json`, add to `exports`, after `"."`: `"./theme": { "types": "./dist/theme.d.ts", "import": "./dist/theme.js", "require": "./dist/theme.cjs" }`. Build: `pnpm exec turbo run build --filter=@ship-it-ui/ui --force`. Record the file list of `packages/ui/dist`, the first line of the built index.js, index.cjs, theme.js, theme.cjs and each chunk theme.js imports, whether any of the theme files or chunks holds `'use client'` or imports `react`, and the declaration files for the theme entry. Yes when theme.js, theme.cjs and the chunks they load carry no directive and no `react` import, and index.js and index.cjs still start with `'use client'`. If not, try once with `splitting: false` and record it. Record the `entry` line and `exports` entry that worked.

  **Q2 — Can the subpath be imported where React must not run?** With the Q1 build in place, run `(cd apps/branded-fixture && node --input-type=module -e "import('@ship-it-ui/ui/theme').then((m) => console.log(typeof m.themeScript, m.themeScript()))")` and `(cd apps/branded-fixture && node -e "const m = require('@ship-it-ui/ui/theme'); console.log(typeof m.createThemeController, m.themeScript())")`. Then, in the docs site's server layout `apps/docs-site/app/layout.tsx` (it has no `'use client'`), temporarily add `import { themeScript } from '@ship-it-ui/ui/theme';` and render `<script dangerouslySetInnerHTML={{ __html: themeScript() }} />` in `<head>` after the existing script. Build with `pnpm exec turbo run build --filter=docs-site` and run `grep -c "ship-it-theme-stub" apps/docs-site/out/index.html` (expect 1 or more). Record the commands and outputs. Yes when both Node commands print `function` and the stub text, and the built page holds the marker.

  **Q3 — Does hydrating a whole document over a script that changed `<html>` stay quiet with `suppressHydrationWarning`, and can a test in packages/ui show it?** Write a temporary test file spike-hydration.test.tsx in the temporary src/theme folder of packages/ui. The tree:

  ```tsx
  const SCRIPT = "document.documentElement.setAttribute('data-theme','light')";
  const tree = (suppress: boolean) => (
    <html lang="en" suppressHydrationWarning={suppress}>
      <head>
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: SCRIPT }} />
      </head>
      <body>
        <p>Body</p>
      </body>
    </html>
  );
  ```

  Steps: `renderToString(tree(true))`; load the markup into the test's document so the inline script runs (try `document.open(); document.write(markup); document.close();`, else a fresh `new JSDOM(markup, { runScripts: 'dangerously' })`); check `data-theme` is `light`; spy on `console.error`; `hydrateRoot(document, tree(true))` inside `await act(async () => {})`; expect no call. With `tree(false)` expect at least one call about `data-theme` or a mismatch. Repeat once with `nonce="abc"`. Run with `pnpm --filter @ship-it-ui/ui exec vitest run src/theme/spike-hydration` (vitest uses React's development build, the only one that reports attribute mismatches). Record the code and messages. Yes when the quiet case logs nothing and the other logs an error.

  **Q4 — Do the ESM and CJS copies share one controller?** With the Q1 build in place, write a temporary test file in apps/branded-fixture whose first line is `// @vitest-environment jsdom`. Import `createThemeController` from `@ship-it-ui/ui/theme` (ESM), and load the same subpath and the root `@ship-it-ui/ui` with `createRequire(import.meta.url)` (CJS). Call the ESM `createThemeController()`, then check that `getThemeController()` from the CJS subpath and from the CJS root return the same object. Run it with `pnpm --filter branded-fixture exec vitest run <file>`. Record whether it passes, and whether jsdom loaded there although the app does not declare it (T4 adds it to the app's development dependencies).

  **The findings file.** Markdown, plain sentences, no consumer names. A title, then one section per question headed exactly `## Q1 — …` to `## Q4 — …` (the question in a few words after the dash), each with "Answer:" (yes or no and one sentence), "Evidence:" (the commands and the output that matters) and "For later cards:" (the configuration or code that worked, to be copied). End the file with one line, either `Verdict: continue` or `Verdict: stop — <reason>`.

  **Continue or stop.** Stop if Q1 finds no configuration that keeps the theme entry free of the directive and of React while the root keeps `'use client'`; if either Node import in Q2 fails, or the docs build fails or lacks the marker; or if Q3's quiet case still logs a hydration error. If Q3 cannot be made to run in jsdom at all, continue, and write "Q3: not testable in jsdom" with the reason: T6 then tests markup only, and the development-server check in the Final check covers hydration (a production build reports no attribute mismatch). Q4 shapes T4 and never stops the plan on its own; record what you found. If the verdict is stop, report it: nothing after this task starts.

  **Leave everything else as it was.** Restore every file you changed (`git checkout -- <paths>`) and delete every temporary file and folder. Rebuild ui (`pnpm exec turbo run build --filter=@ship-it-ui/ui --force`) so no stub is left in `packages/ui/dist`. `git status --porcelain` must then show only the findings file.

- **Verify:** `test -s docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md && echo ok` → prints `ok`; `grep -c "^## Q[1-4] " docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` → prints 4; `grep -cE "^Verdict: (continue|stop)" docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` → prints 1; `git status --porcelain | grep -v "framework-free-theme-controller" | wc -l` → prints 0; `grep -rl "ship-it-theme-stub" packages/ui/dist 2>/dev/null | wc -l` → prints 0; `pnpm format:check` → passes
- **Kind:** test · **Size:** M · **Reversibility:** safe

### T2 — Mode rules and the pre-paint script

- **Depends on:** T1
- **Covers:** FR-1, FR-2, FR-10, AC-1, AC-2, AC-3
- **Files:** `packages/ui/src/theme/types.ts` (new), `packages/ui/src/theme/rules.ts` (new), `packages/ui/src/theme/rules.test.ts` (new), `packages/ui/src/theme/script.ts` (new), `packages/ui/src/theme/script.test.ts` (new), `packages/ui/src/theme/script.acceptance.test.ts` (new), `packages/ui/src/theme/no-react.test.ts` (new), `packages/ui/src/test/jsdom.d.ts` (new)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first. This card writes the framework-free rules and `themeScript`, the text of an inline script that sets the theme on `<html>` before the first paint. A later card (T3) writes the controller that applies the same rules at run time; another (T4) publishes the folder as `@ship-it-ui/ui/theme`. Of FR-1 this card delivers the option rules and the script's half (T3 makes the controller throw on the same options); of FR-10 it delivers only the source guard (AC-3), and T4 publishes the subpath and the root exports. Nothing in `packages/ui/src/theme/` may import `react`, carry `'use client'`, import from outside the folder, or touch `window`, `document` or storage at module scope: Node imports this code (a Vite config, a server layout).

  **`types.ts`** holds the public types, exactly:

  ```ts
  export type Theme = 'dark' | 'light';
  export type ThemeMode = Theme | 'system';
  export type ThemeStorage = 'local' | 'cookie';

  export interface ThemeControllerOptions {
    /** Where the chosen mode is kept: 'local' (localStorage, the default) or 'cookie' (also sent to a server). */
    storage?: ThemeStorage;
    /**
     * The localStorage key or the cookie name. Default 'ship-it-theme', the cookie name
     * @ship-it-ui/next reads. Letters, digits, '_', '.', ':' and '-', 1 to 100 characters.
     * Not starting with `__Host-` or `__Secure-` (the cookie is written without `Secure`).
     */
    storageKey?: string;
    /** The mode used when nothing valid is stored. Default 'dark'. */
    defaultMode?: ThemeMode;
  }

  export interface ThemeSnapshot {
    /** The chosen mode. `undefined` on the server and until the controller has started or a mode was set. */
    readonly mode: ThemeMode | undefined;
    /** The theme on <html>: 'light' or 'dark'. `undefined` when `mode` is. */
    readonly resolved: Theme | undefined;
  }

  export interface ThemeController {
    /** The options it was created with, defaults filled in. */
    readonly options: Readonly<Required<ThemeControllerOptions>>;
    /** Apply the stored or default mode and start listening. A second call does nothing. Does nothing on the server. */
    start(): void;
    /** Remove the DOM observer and the storage and media listeners. Subscribers, the attribute and the snapshot stay. */
    stop(): void;
    getMode(): ThemeMode | undefined;
    getResolved(): Theme | undefined;
    /** The same object until the mode or the resolved theme changes. */
    getSnapshot(): ThemeSnapshot;
    /** Store the mode and apply it. */
    setMode(mode: ThemeMode): void;
    /** Called after each change of the snapshot. Returns a function that unsubscribes. */
    subscribe(listener: () => void): () => void;
    /** Stop, and remove this controller from the document so a later createThemeController makes a new one. For test suites. */
    destroy(): void;
  }
  ```

  `Theme` is the same type `useTheme` declares today in `packages/ui/src/hooks/useTheme.ts:5`; do not touch that file (T8 makes it re-export this one).

  **`rules.ts`** is pure: no DOM, no React. Export:
  - `THEME_ATTRIBUTE = 'data-theme'`, `PREFERS_DARK_QUERY = '(prefers-color-scheme: dark)'`, `THEME_COOKIE_ATTRIBUTES = 'path=/; max-age=31536000; samesite=lax'` (the format `@ship-it-ui/next` writes its cookie in), `SCRIPT_OPTIONS_GLOBAL = '__shipItThemeScript'`, and `DEFAULT_THEME_OPTIONS`, a frozen `{ storage: 'local', storageKey: 'ship-it-theme', defaultMode: 'dark' }`.
  - `parseThemeMode(value: unknown): ThemeMode | undefined`: exactly `'light'`, `'dark'` or `'system'`, otherwise `undefined`.
  - `resolveTheme(mode: ThemeMode, prefersDark: boolean | undefined): Theme`: light and dark resolve to themselves; system resolves to `'light'` only when `prefersDark === false`, otherwise `'dark'` (no `matchMedia` means `undefined`, and dark is the token default).
  - `resolveThemeOptions(options?: ThemeControllerOptions): Readonly<Required<ThemeControllerOptions>>`: fills in the defaults and returns a frozen object; throws a `TypeError` whose message names the option when `storage` is not `'local'` or `'cookie'`, when `storageKey` is not a string (check `typeof` first: `RegExp.test` would turn an object with a `toString` into a passing string), does not match `/^[A-Za-z0-9_.:-]{1,100}$/`, or starts with `__Host-` or `__Secure-` in any case (the message says why: the cookie is written without `Secure`, so browsers would drop it), or when `defaultMode` is not a mode. An option given as `undefined` takes its default.
  - `themeOptionsEqual(a, b): boolean` for two resolved option objects.
  - `readCookieValue(cookie: string, name: string): string | undefined`: split on `;`, trim leading white space from each part, return what follows `name=` in the first part that starts with it. No regular expression built from the name.
  - `isDevelopment(): boolean`: `try { return process.env.NODE_ENV !== 'production'; } catch { return false; }` (a bundler replaces `process.env.NODE_ENV`; a plain page has no `process`). This is how ui writes development warnings elsewhere (`packages/ui/src/utils/color-override.ts:49`), made safe for a page without a bundler.

  **`script.ts`** exports `themeScript(options?: ThemeControllerOptions): string`. It calls `resolveThemeOptions` first, so bad options throw. It returns one line of ES5 (no arrow function, no `let` or `const`, no template literal in the output), an IIFE whose whole body is inside `try { … } catch (e) {}`. It writes in only the resolved, frozen values, by `JSON.stringify` with every `<` then replaced by `\u003c` (valid options hold no `<`, so the output does not change; it is a second guard), and takes the constants from `rules.ts`, so the attribute name, the query, the global's name and the defaults are written once. First it sets `window.__shipItThemeScript` to the resolved options (the controller compares its own with them in development); no DOM attribute, so nothing to hydrate. Its shape:

  ```js
  (function () {
    try {
      window.__shipItThemeScript = {
        storage: 'local',
        storageKey: 'ship-it-theme',
        defaultMode: 'dark',
      };
      var k = 'ship-it-theme',
        d = 'dark',
        v = null;
      /* local */ try {
        v = window.localStorage.getItem(k);
      } catch (e) {}
      /* cookie, instead */ try {
        var c = document.cookie.split(';');
        for (var i = 0; i < c.length; i++) {
          var p = c[i].replace(/^\s+/, '');
          if (p.indexOf(k + '=') === 0) {
            v = p.slice(k.length + 1);
            break;
          }
        }
      } catch (e) {}
      var m = v === 'light' || v === 'dark' || v === 'system' ? v : d,
        t = m;
      if (m === 'system') {
        t = 'dark';
        try {
          if (
            typeof window.matchMedia === 'function' &&
            !window.matchMedia('(prefers-color-scheme: dark)').matches
          )
            t = 'light';
        } catch (e) {}
      }
      var h = document.documentElement;
      if (h.getAttribute('data-theme') !== t) h.setAttribute('data-theme', t);
    } catch (e) {}
  })();
  ```

  Only the reader for the chosen storage is emitted. Never remove the attribute. Put a comment above the function: the output is pinned by a test, because changing its text changes the Content-Security-Policy hash of every page that uses it; a change must be announced in its changeset.

  **Tests.**
  - `rules.test.ts`: `parseThemeMode`, `resolveTheme` (all six cases, including system with `true`, `false` and `undefined`), `resolveThemeOptions` (defaults; each bad option throws a `TypeError` naming it; `''`, `'a</script>'`, `'a b'`, 101 characters, `'__Host-x'`, `'__secure-x'`, `{ toString: () => 'ok' }`, `['ok']` and `42` are rejected; `'ship-it-theme'`, `'theme'` and `'app.theme:v1'` are accepted), `themeOptionsEqual`, and `readCookieValue` (first match, leading spaces, a name that is a prefix of another name such as `theme` beside `theme-x`, absent).
  - `script.test.ts`: the same text from two calls and from equal options in another key order; `themeScript()` and `themeScript({ storage: 'cookie' })` each equal a pinned string literal (write them from your finished output, with a comment saying why they are pinned); running it sets `window.__shipItThemeScript` to the resolved options; the output for `{ storage: 'cookie', storageKey: 'k'.repeat(100), defaultMode: 'system' }` is under 1,024 characters; the output contains no `=>`, no backtick, no `let ` and no `const `; bad options throw a `TypeError`. Then run the script with `new Function(themeScript(options))()` in the test's own document for: a stored `light` (local) → `light`; nothing stored, default dark → `dark`; a `light` cookie with cookie storage → `light`; a stored `blue` → the default; `vi.spyOn(Storage.prototype, 'getItem')` throwing, a throwing `window.localStorage` getter, and with cookie storage a throwing `document.cookie` getter (`Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } })`, the same on `document` for `cookie`; save `Object.getOwnPropertyDescriptor(window, 'localStorage')` first and put it back with `Object.defineProperty`, never `delete` it, since it is an own property and deleting it removes `localStorage`; for `cookie`, deleting the own override is enough) → the default, and nothing thrown; stored `system` with a `matchMedia` mock whose `matches` is true → `dark`, false → `light`, and `window.matchMedia` set to `undefined` → `dark`. Reset the attribute, storage, cookie and `matchMedia` after each case.
  - `script.acceptance.test.ts` proves the attribute is set before the body is parsed. `import { JSDOM } from 'jsdom'` (jsdom 29 is already a development dependency of packages/ui; `@types/jsdom` is not installed, so create `packages/ui/src/test/jsdom.d.ts` declaring only what the test uses: `declare module 'jsdom' { export class JSDOM { constructor(html?: string, options?: { runScripts?: 'dangerously'; url?: string; beforeParse?: (window: Window & typeof globalThis) => void }); readonly window: Window & typeof globalThis; } }`). For each case build `<!doctype html><html><head><script>${script}</script></head><body><script>window.__probe = document.documentElement.getAttribute('data-theme');</script><p>Body</p></body></html>` and create it with `{ runScripts: 'dangerously', url: 'https://app.example/', beforeParse(window) { … } }`, seeding `window.localStorage`, `window.document.cookie` or `window.matchMedia` in `beforeParse`. Read `__probe` from the window and close the window afterwards. Cases: stored `light` → `light`; stored `system` with `matchMedia` matching → `dark`; stored `system` not matching → `light`; nothing stored, default dark → `dark`; a `light` cookie with cookie storage → `light`; and a control page with no theme script → `null`, which shows the probe can fail.
  - `no-react.test.ts`, first line `// @vitest-environment node`: list every `.ts` and `.tsx` file under `packages/ui/src/theme/` (read the folder with `node:fs` from `import.meta.url`), leave out `*.test.ts` and `*.test.tsx`, assert the list is not empty, and assert no file matches `/from\s+['"]react|require\(\s*['"]react|import\s+['"]react/` or contains `'use client'` or `"use client"`. Show it firing once: add `import 'react';` to `script.ts`, see the test fail, restore it, and say so in your report.

  Do not write the controller, an entry file or any export from the package; do not touch `packages/ui/src/index.ts`, `packages/ui/tsup.config.ts`, `packages/ui/package.json` or the hooks.

- **Verify:** `pnpm exec turbo run build --filter=@ship-it-ui/ui^...` → passes; `pnpm --filter @ship-it-ui/ui exec vitest run src/theme` → all pass; `pnpm exec turbo run typecheck lint --filter=@ship-it-ui/ui` → passes; `grep -rlE "from ['\"]react|use client" packages/ui/src/theme --include=*.ts | grep -v "\.test\.ts" | wc -l` → prints 0; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T3 — The theme controller

- **Depends on:** T2
- **Covers:** FR-1, FR-3, FR-4, FR-5, FR-6, FR-7, FR-8, FR-9, AC-4, AC-5, AC-6, AC-7, AC-8, AC-9, AC-10
- **Files:** `packages/ui/src/theme/controller.ts` (new), `packages/ui/src/theme/controller.test.ts` (new), `packages/ui/src/theme/controller.server.test.ts` (new), `packages/ui/src/theme/parity.test.ts` (new)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first (Q4 bears on this card). Write the controller that applies, at run time, the rules `themeScript` applies before paint. Use what `packages/ui/src/theme/types.ts`, `packages/ui/src/theme/rules.ts` and `packages/ui/src/theme/script.ts` (from T2) export; do not change them. The folder's rules hold: no React, no `'use client'`, nothing from outside the folder, nothing touching a browser global at module scope. Of FR-1 this card delivers the controller's half (the same `resolveThemeOptions`, so bad options throw); FR-8 is finished by T4, which shows the built copies share the controller.

  **Exports of `controller.ts`.** Public: `createThemeController(options?: ThemeControllerOptions): ThemeController` and `getThemeController(): ThemeController | undefined` (the `ThemeController` interface, with `destroy()`, and `ThemeSnapshot` are in `types.ts`). Internal, for the React hook only (T4 exports them from no entry): `subscribeThemeStore(listener: () => void): () => void`, `getThemeStoreSnapshot(): ThemeSnapshot` and `getServerThemeSnapshot(): ThemeSnapshot`.

  **Behaviour.**
  1. "In a browser" means `typeof window !== 'undefined' && typeof document !== 'undefined'`, checked inside functions, never at module scope.
  2. **One hub per document.** The slot `globalThis[Symbol.for('@ship-it-ui/theme-controller')]` holds a hub, `{ controller: ThemeController | undefined; subscribers: Set<() => void> }`, created on first use in a browser. Keep no state in module variables: the ESM and the CJS builds each carry their own copy of this file (and the CJS root another), and all of them must find the same hub.
  3. `createThemeController(options)` calls `resolveThemeOptions` (bad options throw). Without a browser it returns a new inert controller that is not registered: `start`, `stop`, `setMode` and `destroy` do nothing and `getSnapshot()` returns the empty snapshot. In a browser, if the hub already has a controller it returns that one; if the options differ (`themeOptionsEqual` is false) and `isDevelopment()` is true, it first calls `console.warn` once, naming both option sets and saying the first controller is kept. Otherwise it creates the controller, stores it in the hub, notifies the subscribers and returns it. Creating does nothing else: no storage read, no attribute, no listener.
  4. `getThemeController()` returns the hub's controller in a browser, and `undefined` otherwise.
  5. **Snapshot.** A frozen `{ mode, resolved }` object, replaced only when one of them changes. Until the first `start()` or `setMode()` it is the shared empty snapshot, a frozen `{ mode: undefined, resolved: undefined }` constant; `getServerThemeSnapshot()` always returns it, whatever a controller holds.
  6. **Reading the stored mode.** Local: `window.localStorage.getItem(key)` inside `try` (the `window.localStorage` getter itself can throw in a sandboxed frame). Cookie: `readCookieValue(document.cookie, key)` inside `try` (the `document.cookie` getter can throw too). On error, `null`. Then `parseThemeMode(value) ?? defaultMode`.
  7. **Writing.** Local: `localStorage.setItem(key, mode)` inside `try`. Cookie: ``document.cookie = `${key}=${mode}; ${THEME_COOKIE_ATTRIBUTES}` `` inside `try`. Errors are swallowed.
  8. **Resolving.** Only when the mode is `system`: `prefersDark = typeof window.matchMedia === 'function' ? window.matchMedia(PREFERS_DARK_QUERY).matches : undefined`; then `resolveTheme(mode, prefersDark)`. For light and dark, `matchMedia` is never called.
  9. **One internal step, `applyMode(mode, { write })`,** used by `start()`, `setMode` and the `storage` handler (only `setMode` passes `write: true`): optionally write storage; resolve; if `document.documentElement.getAttribute(THEME_ATTRIBUTE)` differs from the resolved value, `setAttribute` it (never `removeAttribute`, never another element); attach the media `change` listener when the controller is started, the mode is `system` and `matchMedia` is a function, and remove it otherwise; update the snapshot and notify.
  10. `start()`: does nothing without a browser or when already started. In development, if `window[SCRIPT_OPTIONS_GLOBAL]` exists and is not `themeOptionsEqual` to the controller's options, `console.warn` once that the script and the controller were probably given different options. Marks itself started, reads the stored mode, calls `applyMode(mode, { write: false })`, and attaches: (a) a `MutationObserver` on `document.documentElement` (`attributeFilter: [THEME_ATTRIBUTE]`) that sets `resolved` to `'light'` when the attribute is `light` and `'dark'` otherwise (the token default), updates the snapshot and never writes storage (its own writes are already in the snapshot, so nothing is notified); (b) for `'local'` storage, a `storage` listener on `window` that, when `event.key` is `storageKey` or `null` (`localStorage.clear()`), reads the stored mode and calls `applyMode(mode, { write: false })`. The media listener (step 9) resolves the controller's current mode when it fires.
  11. `setMode(mode)`: does nothing without a browser. If `parseThemeMode(mode)` is undefined, warn in development and return. Otherwise `applyMode(mode, { write: true })`. It works before `start()` too (it then attaches nothing).
  12. `stop()`: disconnects the `MutationObserver` and removes the `storage` and media listeners, and clears the started flag so a later `start()` reads storage again and attaches them anew. The hub's subscribers (React's), the attribute and the snapshot stay.
  13. `subscribe(listener)` adds to the hub's subscribers and returns a function that removes it. "Notify" calls every subscriber after a snapshot change or the registration of a controller.
  14. `subscribeThemeStore(listener)` subscribes to the hub even when no controller exists yet (a component can mount before the controller is created); without a browser it returns a function that does nothing. `getThemeStoreSnapshot()` returns the hub controller's snapshot, or the empty snapshot.
  15. `destroy()`: `stop()`, then remove this controller from the hub (notify the subscribers, who now see the empty snapshot) and delete the slot when no subscriber is left; a later `createThemeController` makes a new controller. JSDoc: for test suites (`afterEach(() => getThemeController()?.destroy())`).

  **Tests.** In `controller.test.ts` (jsdom), one `describe` per area, cleaning up as the conventions say (`getThemeController()?.destroy()` and the rest):
  - Start and set (AC-5): `createThemeController` with each bad option (a key of `''`, `'__Host-x'`, `{ toString: () => 'ok' }` or `42`, an unknown `storage`, an unknown `defaultMode`) throws a `TypeError` naming the option, and `getThemeController()` stays `undefined`; stored mode applied; default when nothing, `blue`, a throwing `getItem`, or a throwing `window.localStorage` or `document.cookie` getter (`Object.defineProperty(window, 'localStorage', { configurable: true, get() { throw new DOMException('denied', 'SecurityError'); } })`, the same on `document` for `cookie`; restore `localStorage` from its saved descriptor, never by `delete`; `start()` and `setMode` do not throw); `setMode` writes `localStorage[key]`, or with cookie storage a cookie that `readCookieValue(document.cookie, key)` reads back; the attribute is `light` or `dark` and never removed; a `MutationObserver` of your own sees no record when `start()` meets the value already there; subscribers are called once per change, not at all when nothing changed, and still after `stop()` then `start()`; `getSnapshot()` returns the same object twice; the snapshot is empty before `start()`, and `getServerThemeSnapshot()` stays empty while a started controller holds `light`; a throwing `setItem` does not throw; `setMode('blue' as never)` changes nothing and warns; two `start()` calls attach one observer and one `storage` listener (spy on `window.addEventListener`); `start()`, `stop()`, `start()` leaves one `storage` listener and one observer, and a `storage` event for the key and an outside `setAttribute` (plus a microtask) are both applied.
  - System (AC-6): with a fresh `vi.fn` assigned to `window.matchMedia` (see the conventions), no call during `start()` and `setMode` for light and dark; with mode `system`, calling the mock list's `change` listener with `{ matches }` flips `getResolved()` and the attribute; `setMode('dark')` and `stop()` remove that listener; in system mode, `start()`, `stop()`, `start()` leaves exactly one change listener, which still flips the attribute; with `window.matchMedia` set to `undefined`, system resolves to `dark` and nothing throws.
  - Other tabs (AC-7): set `localStorage` directly and dispatch `new StorageEvent('storage', { key, newValue })`; the mode is applied and a `setItem` spy is not called; `localStorage.clear()` then an event with `key: null` gives the default; another key changes nothing; with cookie storage, no event changes anything; a `storage` event to `system` followed by a media `change` flips `getResolved()` and the attribute, and a later `storage` event to `light` removes the media listener.
  - Outside changes (AC-8): with mode dark, an outside `setAttribute(THEME_ATTRIBUTE, 'light')` then a microtask gives `getResolved()` `light`, `getMode()` `dark`, storage unchanged, and one notification; an outside `removeAttribute` gives `dark`; with mode system and the system preferring dark, an outside `light` is reflected until a media `change` resolves from the mode again (`dark`); a `<div data-theme="light">` added to the body keeps its attribute through `start()`, `setMode('dark')`, a `storage` event and a system change.
  - One per document (AC-9): a second `createThemeController` returns the same object; different options call `console.warn` once and keep the first options; equal options do not warn; `getThemeController()` returns it; after `destroy()`, `getThemeController()` is `undefined`, a `storage` event changes nothing and a new `createThemeController` returns a new object; with `window.__shipItThemeScript` set to other options, `start()` warns once; with equal options, or no global, it does not.
    `controller.server.test.ts` (AC-10), first line `// @vitest-environment node`: importing the module throws nothing; a bad option such as `storageKey: 42` throws a `TypeError`; `createThemeController()` returns a controller whose `start`, `stop`, `setMode('light')` and `destroy` do not throw; `getThemeController()` is `undefined`; `getSnapshot()` and `getThemeStoreSnapshot()` hold `undefined` values; `themeScript()` returns a string.
    `parity.test.ts` (AC-4): build the table storage (`local`, `cookie`) × stored value (absent, `light`, `dark`, `system`, `blue`, `''`, a throwing getter — `window.localStorage` for local, `document.cookie` for cookie — and for local only a `getItem` that throws) × `matchMedia` (missing, matching, not matching) × `defaultMode` (`light`, `dark`, `system`). For each case: clean up; seed storage and `matchMedia`; run `new Function(themeScript(options))()` and read the attribute; remove the attribute; `getThemeController()?.destroy()`; `createThemeController(options).start()`; read the attribute and `getResolved()`; all three must be equal. Assert the number of cases (135: 72 for local, 63 for cookie) so the table cannot shrink unnoticed.

  Do not export anything from the package (T4 does), and do not add React here.

- **Verify:** `pnpm exec turbo run build --filter=@ship-it-ui/ui^...` → passes; `pnpm --filter @ship-it-ui/ui exec vitest run src/theme` → all pass; `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes, coverage thresholds included; `grep -c "Symbol.for('@ship-it-ui/theme-controller')" packages/ui/src/theme/controller.ts` → prints 1 or more; `grep -rlE "from ['\"]react|use client" packages/ui/src/theme --include=*.ts | grep -v "\.test\.ts" | wc -l` → prints 0; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T4 — Publish the `@ship-it-ui/ui/theme` subpath, and prove the built copies

- **Depends on:** T3, T5
- **Covers:** FR-8, FR-10, AC-11, AC-12, AC-27
- **Files:** `packages/ui/src/theme.ts` (new), `packages/ui/tsup.config.ts` (modify), `packages/ui/package.json` (modify), `packages/ui/src/index.ts` (modify), `packages/ui/src/components/ThemeScript/index.ts` (new), `packages/ui/src/components/ThemeModeControl/index.ts` (new), `apps/branded-fixture/theme.test.ts` (new), `apps/branded-fixture/theme-copies.test.ts` (new), `apps/branded-fixture/theme-vite.test.ts` (new), `apps/branded-fixture/package.json` (modify), `apps/branded-fixture/README.md` (modify), `pnpm-lock.yaml` (modify)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first and use the tsup `entry` line and the `exports` entry its Q1 section records; if they differ from this card, follow the findings and say so in your report. The theme code in `packages/ui/src/theme/` and the hook `packages/ui/src/hooks/useThemeMode.ts` exist; this card publishes them.

  1. **Entry file** `packages/ui/src/theme.ts`, no `'use client'`, a doc comment saying it is the React-free entry for server code, build scripts and plain pages, and the only entry that exports the functions. It exports exactly: the types `Theme`, `ThemeMode`, `ThemeStorage`, `ThemeControllerOptions`, `ThemeSnapshot`, `ThemeController` from `./theme/types`; `themeScript` from `./theme/script`; `createThemeController` and `getThemeController` from `./theme/controller`. Nothing internal.
  2. **Build.** In `packages/ui/tsup.config.ts`, `entry: ['src/index.ts', 'src/theme.ts']`; change nothing else.
  3. **Exports.** In `packages/ui/package.json`, after `"."`: `"./theme": { "types": "./dist/theme.d.ts", "import": "./dist/theme.js", "require": "./dist/theme.cjs" }`.
  4. **Root entry.** In `packages/ui/src/index.ts`, after the `// Hooks` block, add a `// Theme` block with the types only, `export type { ThemeController, ThemeControllerOptions, ThemeMode, ThemeSnapshot, ThemeStorage } from './theme';` (not `Theme`, which `./hooks` already exports; not the functions: imported from the `'use client'` root into a Next.js server component they would be client references that throw), and `export * from './components/ThemeScript';`. In the "Components — inputs" block add `export * from './components/ThemeModeControl';` after `Textarea`. Create `packages/ui/src/components/ThemeScript/index.ts` and `packages/ui/src/components/ThemeModeControl/index.ts`, each `export {};` under a one-line comment saying the component is added by a later commit: T6 and T7 then fill them without editing the root entry.
  5. **The branded test app** tests the built package, because turbo builds ui before this app's tests (and not before ui's own). Add `"jsdom": "^29.1.1"` and `"vite": "^6.4.4"` (the versions `packages/ui/package.json` and the root `package.json` use; both are already in the lockfile) to `devDependencies` in `apps/branded-fixture/package.json`, in alphabetical place, and run `pnpm install`. Read `git diff 19fd134 -- pnpm-lock.yaml`: it may change only the `apps/branded-fixture` importer, and in `snapshots:` only peer variants of packages already there; it must add no package resolution. Run `pnpm audit` and put the diff stat and the audit output in your report.
     - `apps/branded-fixture/theme.test.ts` (node; first assert `typeof document === 'undefined'`). With `createRequire(import.meta.url)`, find the built folder as the directory of `require.resolve('@ship-it-ui/ui/theme')`. Starting from `theme.js` and `theme.cjs`, collect every relative file they load (follow `from "./…"`, `import("./…")`, `import "./…"` and `require("./…")` recursively). Assert: none contains `'use client'` or `"use client"`; none matches `/from\s*["']react|require\(\s*["']react|import\s*["']react/`; the first non-empty line of the root `index.js` and `index.cjs` is `'use client';`; `require('@ship-it-ui/ui')` has no `createThemeController`, `getThemeController` or `themeScript`; `exports['./theme']` in ui's `package.json` (`require('@ship-it-ui/ui/package.json')`) equals the object above. Then `await import('@ship-it-ui/ui/theme')`: the three functions exist; `getThemeController()` is `undefined`; `createThemeController().start()` does not throw; `require('@ship-it-ui/ui/theme').themeScript()` equals the ESM one. Show it firing once: add `import 'react';` to `packages/ui/src/theme/controller.ts`, rebuild ui (`pnpm exec turbo run build --filter=@ship-it-ui/ui`), see this test and `packages/ui/src/theme/no-react.test.ts` fail, restore, rebuild, and report it.
     - `apps/branded-fixture/theme-copies.test.ts`, first line `// @vitest-environment jsdom`. Import the ESM subpath; load the CJS subpath, the CJS root (`@ship-it-ui/ui`), `react` and `react-dom/client` with `createRequire`, so the root and React share one copy. `const controller = esm.createThemeController({ storageKey: 'fixture-theme' })`; expect the CJS subpath's `getThemeController()` to be that object; `controller.start()`; `cjsTheme.getThemeController()!.setMode('light')`; expect `data-theme` on `<html>` to be `light` and `localStorage.getItem('fixture-theme')` to be `'light'`. Then render, with `React.createElement` inside `React.act`, a component that prints the CJS root's `useThemeMode().mode`, and expect `light`. Clean up with `getThemeController()?.destroy()` and the rest the conventions list. Use T1's Q4 code if it recorded one.
     - `apps/branded-fixture/theme-vite.test.ts` (node). The plugin below is the one the docs will show; T11 copies it from this file after prettier has formatted it, so keep its names and values:

       ```ts
       const theme = {
         storageKey: 'my-app-theme',
         defaultMode: 'system',
       } as const satisfies ThemeControllerOptions;
       const themeScriptPlugin: Plugin = {
         name: 'ship-it-theme-script',
         transformIndexHtml: () => [
           { tag: 'script', children: themeScript(theme), injectTo: 'head-prepend' },
         ],
       };
       ```

       (`themeScript` and the type from `@ship-it-ui/ui/theme`, `build` and `Plugin` from `vite`.) In a folder from `mkdtemp(join(tmpdir(), 'theme-vite-'))`, write an `index.html` (`<!doctype html><html><head><title>t</title></head><body><div id="root"></div><script type="module" src="./main.js"></script></body></html>`) and a one-line `main.js`; run `build({ root, configFile: false, logLevel: 'silent', plugins: [themeScriptPlugin], build: { outDir, emptyOutDir: true } })`; read the built `index.html` and assert that the first element after `<head>` is a `<script>` whose text is exactly `themeScript(theme)`. Remove the folder afterwards.

     - In `apps/branded-fixture/README.md`, add one paragraph: the app imports `@ship-it-ui/ui/theme` as a consumer does, checks that the built subpath and every file it loads carry no `'use client'` and no React while the root keeps the directive, that the ESM and CJS copies share one theme controller, and that the documented Vite plugin puts the script first in `<head>`.

  If the build puts `'use client'` into a file the theme entry loads, or the root loses it, stop and report; do not work around it.

- **Verify:** `pnpm install --frozen-lockfile` → passes; `git diff 19fd134 -- pnpm-lock.yaml | grep -c "^[+-].*resolution:"` → prints 0; `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/ui --filter=branded-fixture` → all pass; `(cd apps/branded-fixture && node --input-type=module -e "import('@ship-it-ui/ui/theme').then((m) => console.log(typeof m.themeScript, typeof m.createThemeController, typeof m.getThemeController))")` → prints `function function function`; `(cd apps/branded-fixture && node -e "console.log(typeof require('@ship-it-ui/ui').createThemeController)")` → prints `undefined`; `head -c 13 packages/ui/dist/index.js` → prints `'use client';`; `grep -c "use client" packages/ui/dist/theme.js packages/ui/dist/theme.cjs` → prints 0 for each file; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T5 — `useThemeMode`

- **Depends on:** T3
- **Covers:** FR-11, AC-13
- **Files:** `packages/ui/src/hooks/useThemeMode.ts` (new), `packages/ui/src/hooks/useThemeMode.test.tsx` (new), `packages/ui/src/hooks/index.ts` (modify)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first. Add the React hook that reads the theme controller (`packages/ui/src/theme/controller.ts`).

  ```ts
  'use client';
  export interface UseThemeModeResult {
    /** The chosen mode; `undefined` on the server and until a controller has started. */
    mode: ThemeMode | undefined;
    /** The theme on <html>; `undefined` when `mode` is. */
    resolved: Theme | undefined;
    /** Store and apply a mode through the running controller. */
    setMode: (mode: ThemeMode) => void;
  }
  export function useThemeMode(): UseThemeModeResult;
  ```

  Build it on `useSyncExternalStore(subscribeThemeStore, getThemeStoreSnapshot, getServerThemeSnapshot)`, imported from `../theme/controller` (the types from `../theme/types`), as `packages/ui/src/patterns/Tabs/useMediaQuery.ts` is built: the server snapshot and the value before a controller starts hold `undefined`. The hook reads nothing itself: no storage, no `matchMedia`, no `document`. `setMode` is stable (`useCallback` with no dependencies): it calls `getThemeController()?.setMode(mode)`; with no controller it calls `console.warn` when `isDevelopment()` (from `../theme/rules`) is true, saying to call `createThemeController(options).start()` once on the client, and does nothing else. Return a memoised object that changes only with the snapshot. JSDoc: what it returns, that an app starts one controller itself, and that it is safe in server rendering. Export it from `packages/ui/src/hooks/index.ts`: `export { useThemeMode, type UseThemeModeResult } from './useThemeMode';` after the `useTheme` line.

  Tests in `useThemeMode.test.tsx`: `renderToString` of a component showing `mode` and `resolved`, run while a started controller holds `light` (stored), renders the `undefined` state, proving the server snapshot is used (render to a string as `packages/ui/src/patterns/Tabs/Tabs.test.tsx` does near line 290); with a started controller (stored `light`), the component shows `light`/`light`; a controller created and started after the component mounted is picked up (wrap in `act`); clicking a button that calls `setMode('dark')` updates two mounted components at once and writes `data-theme="dark"`; with mode `system` and a `matchMedia` mock, `resolved` follows a `change` event; with no controller, `setMode` warns once and the values stay `undefined`. Clean up as the conventions say.

- **Verify:** `pnpm exec turbo run build --filter=@ship-it-ui/ui^...` → passes; `pnpm --filter @ship-it-ui/ui exec vitest run src/hooks/useThemeMode` → all pass; `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `grep -c "useThemeMode" packages/ui/src/hooks/index.ts` → prints 1; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T6 — `ThemeScript`

- **Depends on:** T4
- **Covers:** FR-12, AC-14
- **Files:** `packages/ui/src/components/ThemeScript/ThemeScript.tsx` (new), `packages/ui/src/components/ThemeScript/ThemeScript.test.tsx` (new), `packages/ui/src/components/ThemeScript/index.ts` (modify)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first; its Q3 section has the hydration test recipe. Add a component that renders the theme controller's pre-paint script into server-rendered HTML.

  ```tsx
  export interface ThemeScriptProps extends ThemeControllerOptions {
    /** The nonce your Content-Security-Policy allows inline scripts by. */
    nonce?: string;
  }
  export function ThemeScript({ nonce, ...options }: ThemeScriptProps): JSX.Element {
    return (
      <script
        nonce={nonce}
        suppressHydrationWarning
        dangerouslySetInnerHTML={{ __html: themeScript(options) }}
      />
    );
  }
  ThemeScript.displayName = 'ThemeScript';
  ```

  `themeScript` comes from `../../theme/script`, the types from `../../theme/types`. No `'use client'` (no hook, no handler). No `forwardRef`: nothing should hold the script element. JSDoc on the component: render it in `<head>` of server-rendered HTML (a Next.js root layout, react-router's framework `Layout`, `renderToString`), with `suppressHydrationWarning` on `<html>` because the script changes `<html>` before React hydrates; pass the same options to `createThemeController`; a script React renders on the client never runs (React does not run scripts it creates), so a single-page app built from a static `index.html` puts `themeScript(options)` into that file at build time instead; bad options throw. Replace `export {};` in `packages/ui/src/components/ThemeScript/index.ts` with `export { ThemeScript, type ThemeScriptProps } from './ThemeScript';`.

  Tests in `ThemeScript.test.tsx` (use `renderToStaticMarkup` from `react-dom/server`): with `storageKey="k" defaultMode="system" nonce="abc"` the markup equals `<script nonce="abc">` + `themeScript({ storageKey: 'k', defaultMode: 'system' })` + `</script>`; without `nonce` there is no `nonce` attribute; `storageKey="a b"` throws a `TypeError`. Then the hydration test, as T1's Q3 recorded it: server-render a document with `<ThemeScript storageKey="k" />` in `<head>` and `suppressHydrationWarning` on `<html>`, with `light` stored under `k`, let the script run, check `data-theme` is `light`, hydrate with `hydrateRoot(document, …)` and expect no `console.error`; without `suppressHydrationWarning` on `<html>`, expect at least one. If the findings say Q3 is not testable in jsdom, write only the markup tests and say so in your report (the development-server check in the Final check covers hydration; a production build reports no attribute mismatch).

- **Verify:** `pnpm exec turbo run build --filter=@ship-it-ui/ui^...` → passes; `pnpm --filter @ship-it-ui/ui exec vitest run src/components/ThemeScript` → all pass; `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `grep -c "use client" packages/ui/src/components/ThemeScript/ThemeScript.tsx` → prints 0; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T7 — `ThemeModeControl` and `MenuRadioItem`

- **Depends on:** T4, T5
- **Covers:** FR-13, FR-14, AC-15, AC-16
- **Files:** `packages/ui/src/components/ThemeModeControl/ThemeModeControl.tsx` (new), `packages/ui/src/components/ThemeModeControl/ThemeModeControl.test.tsx` (new), `packages/ui/src/components/ThemeModeControl/index.ts` (modify), `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx` (modify), `packages/ui/src/components/DropdownMenu/index.ts` (modify), `packages/ui/src/components/DropdownMenu/DropdownMenu.test.tsx` (modify)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first. Two controls for choosing a mode: a segmented control, and a radio item for menus (the docs site's topbar menu uses it).

  **`ThemeModeControl`**, `'use client'`, built on `SegmentedControl` (`packages/ui/src/components/SegmentedControl/SegmentedControl.tsx`) and `useThemeMode` (`packages/ui/src/hooks/useThemeMode.ts`; import it from `../../hooks/useThemeMode`):

  ```ts
  export interface ThemeModeControlLabels {
    light: string; // default "Light"
    dark: string; // default "Dark"
    system: string; // default "System"
  }
  export interface ThemeModeControlProps extends Omit<
    SegmentedControlProps,
    'options' | 'value' | 'defaultValue' | 'onValueChange'
  > {
    /** Replace the option names. */
    labels?: Partial<ThemeModeControlLabels>;
    /** Called after a mode the user chose has been stored and applied. */
    onModeChange?: (mode: ThemeMode) => void;
  }
  ```

  `forwardRef<HTMLDivElement, ThemeModeControlProps>`, `displayName` `'ThemeModeControl'`. Options in this order: `light` (icon `sun`), `dark` (icon `moon`), `system` (icon `monitor`), with the merged labels. `value={mode ?? ''}`: Radix's radio group treats `''` as controlled with nothing checked, while `undefined` would make it uncontrolled, so before a controller starts (and on the server) nothing is checked. `onValueChange`: keep the value only if it is one of the three modes, then `setMode(mode)` and `onModeChange?.(mode)`. `aria-label` defaults to `"Theme"` unless the caller passes `aria-label` or `aria-labelledby`. Every other prop is passed through. Do not read storage, `document` or `matchMedia`. Replace `export {};` in `packages/ui/src/components/ThemeModeControl/index.ts` with exports of `ThemeModeControl`, `ThemeModeControlProps` and `ThemeModeControlLabels`. `SegmentedControl`'s items draw focus with a ring only, so their focus is not visible in forced colours (F-16); that is an existing gap in `SegmentedControl`, left to OQ-4: do not edit `SegmentedControl`.

  **`MenuRadioItem`** in `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx`, right after `MenuCheckboxItem` (line 227), copied from it: `forwardRef<HTMLDivElement, MenuRadioItemProps>` around `RadixMenu.RadioItem`, with the same `itemBase`, `textValue ?? labelText(children)`, and the check glyph in a `RadixMenu.ItemIndicator`; use logical properties for the new item (`ps-[26px]`, `start-2` where the checkbox item has `pl-[26px]` and `left-2`). `export type MenuRadioItemProps = RadixMenu.DropdownMenuRadioItemProps;` and `displayName` `'MenuRadioItem'`. Add `MenuRadioItem` and `type MenuRadioItemProps` to `packages/ui/src/components/DropdownMenu/index.ts`, after `MenuCheckboxItem`. Do not change the other items.

  **Tests.** `ThemeModeControl.test.tsx`: a radio group named "Theme" with radios Light, Dark and System (`getByRole('radio', { name })`); with no controller, none is checked, and clicking Light checks nothing and warns (the value `''` keeps the group controlled; `undefined` would let the click check it); `renderToString` while a started controller holds `system` shows none checked (`aria-checked="true"` absent); with a started controller holding `system` (stored), System is checked; a controller created and started after mount checks System, and a `console.error` spy sees no controlled/uncontrolled warning; clicking Light writes `data-theme="light"` and stores `light`, checks Light, and calls `onModeChange` with `'light'`; `labels={{ light: 'Day' }}` names the first radio "Day"; `aria-label="Colour scheme"` replaces the name; axe finds no violation; the ref reaches the group's `div`. In `DropdownMenu.test.tsx`, add a `describe('MenuRadioItem')` and change no existing test: inside an open menu with `DropdownMenuRadioGroup value="b"`, items are `menuitemradio`, `b` has `aria-checked="true"` and `a` does not; choosing `a` calls `onValueChange` with `'a'`; axe on `document.body` with the `region` rule off finds no violation. Clean up controllers as the conventions say.

- **Verify:** `pnpm exec turbo run build --filter=@ship-it-ui/ui^...` → passes; `pnpm --filter @ship-it-ui/ui exec vitest run src/components/ThemeModeControl src/components/DropdownMenu` → all pass; `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `grep -c "MenuRadioItem" packages/ui/src/components/DropdownMenu/index.ts` → prints 1 or more; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T8 — `useTheme` goes through a running controller, and sees every outside change

- **Depends on:** T3
- **Covers:** FR-15, FR-16, AC-17, AC-18
- **Files:** `packages/ui/src/hooks/useTheme.ts` (modify), `packages/ui/src/hooks/useTheme.test.tsx` (new)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first. `useTheme` (`packages/ui/src/hooks/useTheme.ts`) stays as it is in what it returns, its initial `'dark'` state and its sync effect. Three changes:
  1. **One `Theme`.** Replace `export type Theme = 'dark' | 'light';` (line 5) with `import type { Theme } from '../theme/types';` and `export type { Theme };`, so the hooks barrel (`packages/ui/src/hooks/index.ts:11`) exports the same type the theme module does. The type itself is unchanged.
  2. **Delegation.** At the start of `setTheme`, `const controller = getThemeController();` (from `../theme/controller`). If there is one: set `internalMutation.current = true` only when `document.documentElement.getAttribute('data-theme') !== next` (the controller writes the attribute only when it differs, and always writes `light` or `dark`), call `controller.setMode(next)`, call `setThemeState(next)`, and return. `toggle` keeps calling `setTheme`, so it delegates too.
  3. **The flag bug** (F-3): on the path without a controller, `removeAttribute` on an absent attribute queues no mutation, so the flag stayed `true` and swallowed the next outside change. Set the flag only when the write will queue a mutation: always before `setAttribute`, and before `removeAttribute` only when the attribute exists.
     Update the JSDoc: when a theme controller is running, `setTheme` and `toggle` go through it, so the choice is stored and dark is written as `data-theme="dark"`; otherwise nothing changed. Keep `'use client'`.

  Tests in `useTheme.test.tsx` (new; no test file exists for this hook): write the flag test first and record that it fails on the unchanged code. Without a controller: `setTheme('light')` writes `light`; `setTheme('dark')` removes the attribute (today's behaviour, kept). The flag (AC-18): with no attribute, `setTheme('dark')` inside `act`, then an outside `setAttribute('data-theme', 'light')` and `await act(async () => {})`: `theme` is `light`. With a started controller (local storage, key `k`): `setTheme('light')` stores `light` under `k`, writes `light`, and `controller.getMode()` is `light`; `toggle()` then writes `data-theme="dark"` (present, not removed) and stores `dark`; `theme` follows each time; a `console.error` spy sees no act() warning. Clean up as the conventions say.

- **Verify:** `pnpm exec turbo run build --filter=@ship-it-ui/ui^...` → passes; `pnpm --filter @ship-it-ui/ui exec vitest run src/hooks/useTheme.test` → all pass; `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `grep -c "getThemeController" packages/ui/src/hooks/useTheme.ts` → prints 1 or more; `pnpm format:check` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T9 — `@ship-it-ui/next` stays as it is: guard tests

- **Depends on:** T4, T8
- **Covers:** FR-17, FR-18, AC-19, AC-20
- **Files:** `packages/next/src/ThemeBootstrap.test.tsx` (modify), `packages/next/src/ThemeToggle.test.tsx` (modify)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first. `@ship-it-ui/next` does not change: a Next.js app that wants light, dark and system renders `ThemeScript` from `@ship-it-ui/ui` with `storage: 'cookie'`. This card adds tests only, so a later change cannot alter the package's output unnoticed; do not edit any non-test file under `packages/next/src`, and change no existing test.
  1. In `ThemeBootstrap.test.tsx`, add a test that `renderToStaticMarkup(<ThemeBootstrap />)` (from `react-dom/server`) and `buildBootstrapScript()` equal string literals you capture from the unchanged code (the script is `packages/next/src/ThemeBootstrap.tsx:47` with `ship-it-theme` written in), with a comment: existing Next.js apps must see no new hydration warning on a patch. Show it firing once by adding a space to the script, and restore.
  2. In `ThemeToggle.test.tsx`, add a test: create a controller with `createThemeController({ storage: 'cookie' })` from `@ship-it-ui/ui/theme` and start it; render `<ThemeToggle label="Theme" />`; click the switch; expect `getThemeController()!.getMode()` to be `light`, `document.cookie` to contain `ship-it-theme=light`, and `data-theme` to be `light`. It works through `useTheme`'s delegation (T8). Clean up with `getThemeController()?.destroy()` and the rest the conventions list, after RTL's `cleanup()`.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/next` → all pass; `git diff 19fd134 --stat -- packages/next/src ':(exclude)packages/next/src/*.test.ts' ':(exclude)packages/next/src/*.test.tsx' | wc -l` → prints 0; `pnpm format:check` → passes
- **Kind:** test · **Size:** S · **Reversibility:** safe

### T10 — The docs site uses the controller

- **Depends on:** T6, T7
- **Covers:** FR-19, AC-21
- **Files:** `apps/docs-site/lib/theme.ts` (new), `apps/docs-site/app/layout.tsx` (modify), `apps/docs-site/components/shell/StartThemeController.tsx` (new), `apps/docs-site/components/shell/ThemeMenu.tsx` (new), `apps/docs-site/components/shell/AppTopbar.tsx` (modify), `apps/docs-site/components/shell/ThemeToggle.tsx` (delete)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first. The docs site has its own theme code: an inline script reading `localStorage.theme` in `apps/docs-site/app/layout.tsx` (line 30) and a toggle in `apps/docs-site/components/shell/ThemeToggle.tsx`, mounted in `apps/docs-site/components/shell/AppTopbar.tsx` (line 50). Replace both with the controller. The site is a static export: keep localStorage, and keep the key `theme` its readers already have (`light` and `dark` are valid modes, so nothing is migrated).
  1. `apps/docs-site/lib/theme.ts`: `import type { ThemeControllerOptions } from '@ship-it-ui/ui/theme';` and `export const THEME_OPTIONS = { storageKey: 'theme', defaultMode: 'dark' } as const satisfies ThemeControllerOptions;`, with a comment: the key readers already have, and dark for a first visit, as before.
  2. `apps/docs-site/components/shell/StartThemeController.tsx`, `'use client'`: a component that returns `null` and, in a `useEffect` with no dependencies, calls `const controller = createThemeController(THEME_OPTIONS); controller.start(); return () => controller.stop();` (`createThemeController` from `@ship-it-ui/ui/theme`).
  3. `apps/docs-site/app/layout.tsx` (a server component; keep it one): remove the `themeBootstrap` constant and the `<script>` that renders it; render `<ThemeScript {...THEME_OPTIONS} />` (from `@ship-it-ui/ui`) in `<head>`, and `<StartThemeController />` as the first child of `<body>`, before `<ToastProvider>`. Keep `suppressHydrationWarning` on `<html>`. Rewrite the comment: the theme controller from `@ship-it-ui/ui` sets the theme before paint and keeps it; localStorage because a static export has no per-request cookies.
  4. `apps/docs-site/components/shell/ThemeMenu.tsx`, `'use client'`: a `DropdownMenu` whose trigger (`DropdownMenuTrigger asChild`) is a `<button type="button" aria-label="Theme">` with the old toggle's classes plus `focus-visible:outline-hidden`, holding `<span aria-hidden className="inline-flex"><IconGlyph name={resolved === 'light' ? 'sun' : 'moon'} size={14} /></span>` (`IconGlyph` from `@ship-it-ui/icons`). `resolved` comes from `useThemeMode()`; on the server and while hydrating it is `undefined`, which shows the moon, so the markup matches. `DropdownMenuContent align="end"` holds a `DropdownMenuRadioGroup value={mode ?? ''}` whose `onValueChange` calls `setMode` only for `light`, `dark` or `system`, and three `MenuRadioItem`s: Light, Dark, System. All parts from `@ship-it-ui/ui`.
  5. `AppTopbar.tsx`: render `<ThemeMenu />` where `<ThemeToggle />` was, and import it instead. Delete `apps/docs-site/components/shell/ThemeToggle.tsx`.
     Change nothing else in the shell. If the build or the console in `pnpm --filter docs-site dev` shows a hydration error, stop and report it.
- **Verify:** `pnpm exec turbo run build lint typecheck --filter=docs-site` → all pass; `test ! -e apps/docs-site/components/shell/ThemeToggle.tsx && echo gone` → prints `gone`; `grep -c "ThemeToggle" apps/docs-site/components/shell/AppTopbar.tsx` → prints 0; `grep -c "localStorage.getItem('theme')" apps/docs-site/out/index.html` → prints 0; `(cd apps/docs-site && node --input-type=module -e "import { themeScript } from '@ship-it-ui/ui/theme'; import { readFileSync } from 'node:fs'; console.log(readFileSync('out/index.html', 'utf8').includes(themeScript({ storageKey: 'theme', defaultMode: 'dark' })))")` → prints `true`; `grep -c "MenuRadioItem" apps/docs-site/components/shell/ThemeMenu.tsx` → prints 1 or more; `pnpm format:check` → passes
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T11 — Docs: theme modes, the control, Next.js, and the menu's radio items

- **Depends on:** T8, T9, T10
- **Covers:** FR-20, AC-22
- **Files:** `apps/docs-site/app/(docs)/get-started/theme-modes/page.mdx` (new), `apps/docs-site/app/(docs)/get-started/theming/page.mdx` (modify), `apps/docs-site/app/(docs)/get-started/next/page.mdx` (modify), `apps/docs-site/app/(docs)/components/theme-mode-control/page.mdx` (new), `apps/docs-site/app/(docs)/components/dropdown-menu/page.mdx` (modify), `apps/docs-site/examples/theme-mode-control/default.tsx` (new), `apps/docs-site/examples/dropdown-menu/radio-items.tsx` (new), `apps/docs-site/content/navigation.ts` (modify), `packages/ui/README.md` (modify)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first. Document the controller. Write plain, short sentences; use `my-app-theme` as the example key; name no consumer. Every code sample must match the built API (read `packages/ui/src/theme.ts`, `packages/ui/src/components/ThemeScript/ThemeScript.tsx` and `packages/ui/src/components/ThemeModeControl/ThemeModeControl.tsx`). Functions are imported from `@ship-it-ui/ui/theme`, components and hooks from `@ship-it-ui/ui`; every recipe passes one options constant to both the script and the controller.

  **New page "Theme modes"** (`apps/docs-site/app/(docs)/get-started/theme-modes/page.mdx`), sections in this order:
  - What it does: light, dark and system; the choice stored in localStorage (default) or a cookie; the script sets `data-theme="light"` or `"dark"` on `<html>` before paint; System follows the operating system live; with localStorage other tabs follow at once, with a cookie on their next load. The options table: `storage`, `storageKey` (default `ship-it-theme`, the allowed characters, no `__Host-` or `__Secure-` prefix), `defaultMode` (default `dark`). Functions from `@ship-it-ui/ui/theme` (React-free, safe in server code and build scripts), components and hooks from `@ship-it-ui/ui`. Pass one options constant to the script and the controller; in development `start()` warns when they differ.
  - "A single-page app (Vite)": a shared `theme.config.ts` exporting the options; `vite.config.ts` with the plugin copied from `apps/branded-fixture/theme-vite.test.ts` (where a test runs it), importing `themeScript` from `@ship-it-ui/ui/theme` (safe in Node: no React); and in `main.tsx`, `createThemeController(theme).start();` before `createRoot(…).render(…)`.
  - "react-router (framework mode)": `<ThemeScript {...theme} />` first in `<head>` of the root `Layout`, `suppressHydrationWarning` on `<html>`, and the controller started in `entry.client.tsx` before `hydrateRoot`.
  - "A hand-written page": print the script with `node --input-type=module -e "import('@ship-it-ui/ui/theme').then(({ themeScript }) => console.log(themeScript({ storageKey: 'my-app-theme' })))"` and paste it into a `<script>` at the top of `<head>`; print it again after each upgrade. Only that script must be inline: the controller comes from the page's own bundle, a `<script type="module">` built from code that imports `createThemeController` from `@ship-it-ui/ui/theme` and calls `.start()` with the same options; a button calls `getThemeController()?.setMode('dark')`.
  - "Next.js": with localStorage, `<ThemeScript {...theme} />` in the root layout's `<head>`, `suppressHydrationWarning` on `<html>`, and a small client component that starts the controller in `useEffect` and stops it in the clean-up (the docs site does exactly this); for a choice the server can read, `const theme = { storage: 'cookie', … } as const`, passed to `<ThemeScript {...theme} />` and to `createThemeController(theme)`. Never render `data-theme` on `<html>` from the server beside this script: React would own the attribute and remove it on a refresh once System is chosen. Link to the Next.js page.
  - "Choosing a mode": `ThemeModeControl` (link to its page), `useThemeMode()` for a control of your own (its return values, `undefined` before start and on the server), and a `DropdownMenu` with `MenuRadioItem` (link). One sentence: without a started controller nothing is checked and `setMode` warns in development.
  - "Moving to the controller": pass the key the app already stores the choice under when its values are `light`, `dark` or `system` (a `@ship-it-ui/next` app: `storage: 'cookie'` and the default key `ship-it-theme`); otherwise a few lines to run before `start()` that read the old value, call `setMode` with the matching mode and remove the old key; the first load after such a migration paints the default once.
  - "In tests": `afterEach(() => getThemeController()?.destroy())`, after the testing library's clean-up.
  - "Content-Security-Policy": `nonce` on `ThemeScript`; or a hash computed at build time, `createHash('sha256').update(themeScript(theme)).digest('base64')` (from `node:crypto`), allowed as `'sha256-<hash>'`. The text is the same for the same options; when a release changes it, its changelog says so.
  - "`suppressHydrationWarning`": why `<html>` needs it (the script changes `<html>` before React hydrates), and that `ThemeScript` renders on the server only: a script React creates on the client never runs.
  - "With `useTheme`": `useTheme` keeps working; while a controller runs, `setTheme` and `toggle` go through it and are stored; an outside change of `data-theme` is shown but not stored.
  - "Recipes": a `theme-color` meta kept in step through `getThemeController()?.subscribe(…)` and `getResolved()`.
  - "Out of scope": transition suppression, live cross-tab updates with a cookie, custom storage, targets other than `<html>`, a CSS fallback without script; nested scopes are unaffected.
  - `<PropsTable component="ThemeScript" />`, then `<EditOnGithub source="apps/docs-site/app/(docs)/get-started/theme-modes/page.mdx" />`.

  **Theming page:** under the first code sample, one paragraph: for light, dark and system, stored, before paint, see Theme modes (link `/get-started/theme-modes/`). Add `<EditOnGithub source="apps/docs-site/app/(docs)/get-started/theming/page.mdx" />` at the end.
  **Next.js page:** a section "Light, dark and system" before "Plain React fallback": one constant `const theme = { storage: 'cookie', defaultMode: 'system' } as const`; `<ThemeScript {...theme} nonce={nonce} />` (from `@ship-it-ui/ui`) in `<head>` instead of `ThemeBootstrap`; `suppressHydrationWarning` on `<html>` and no `data-theme` from the server (why: as above); a client component starting `createThemeController(theme)` (from `@ship-it-ui/ui/theme`); `ThemeToggle` and `useTheme` go through it. Say that `ThemeBootstrap` reads only dark and light, as before, so a `system` cookie shows dark under it, and that its own set-up may keep seeding `data-theme` from `getThemeFromCookies`, which never returns `system`.
  **Component page** `apps/docs-site/app/(docs)/components/theme-mode-control/page.mdx`, shaped like `apps/docs-site/app/(docs)/components/segmented-control/page.mdx`: what it is; that it needs a started controller (this site runs one, so the example changes the whole site); `<LivePreview example="theme-mode-control/default" />`; `<PropsTable component="ThemeModeControl" />`; accessibility (a radio group named "Theme"; arrow keys); `<EditOnGithub … />`. Example `apps/docs-site/examples/theme-mode-control/default.tsx`: `'use client'`, renders `<ThemeModeControl />`.
  **DropdownMenu page:** a section "Radio items" after "Checkbox items": `MenuRadioItem` inside `DropdownMenuRadioGroup`, one checked at a time; `<LivePreview example="dropdown-menu/radio-items" />`. Example `apps/docs-site/examples/dropdown-menu/radio-items.tsx`, copied in shape from `apps/docs-site/examples/dropdown-menu/checkbox-items.tsx`: a "Sort" button and three radio items (Newest, Oldest, Name) held in `useState`.
  **Navigation** (`apps/docs-site/content/navigation.ts`): `{ title: 'Theme modes', slug: 'get-started/theme-modes' }` after Theming; `{ title: 'ThemeModeControl', slug: 'components/theme-mode-control' }` after Textarea in Inputs.
  **`packages/ui/README.md`:** under "Theming and routing", a bullet for theme modes (`@ship-it-ui/ui/theme`, `ThemeScript`, `useThemeMode`, `ThemeModeControl`) linking the new page; add `useThemeMode` to the hooks line of the architecture tree, and a `theme/` line (React-free controller and script).

- **Verify:** `pnpm exec turbo run build --filter=docs-site` → passes; `test -f apps/docs-site/out/get-started/theme-modes/index.html && test -f apps/docs-site/out/components/theme-mode-control/index.html && echo ok` → prints `ok`; `grep -rl "Unknown example" apps/docs-site/out --include=index.html | wc -l` → prints 0; `grep -rl "No props metadata" apps/docs-site/out --include=index.html | wc -l` → prints 7; `grep -c "Props for ThemeModeControl" apps/docs-site/out/components/theme-mode-control/index.html` → prints 1 or more; `grep -c "Props for ThemeScript" apps/docs-site/out/get-started/theme-modes/index.html` → prints 1 or more; `grep -c "get-started/theme-modes\|components/theme-mode-control" apps/docs-site/content/navigation.ts` → prints 2; `for p in "suppressHydrationWarning" "name: 'ship-it-theme-script'" "injectTo: 'head-prepend'" "storage: 'cookie'" "destroy()"; do grep -c -F "$p" "apps/docs-site/app/(docs)/get-started/theme-modes/page.mdx"; done` → prints five counts, each 1 or more; `grep -c "ThemeBootstrap modes\|getThemeModeFromCookies" "apps/docs-site/app/(docs)/get-started/next/page.mdx"` → prints 0; `pnpm format:check` → passes
- **Kind:** docs · **Size:** M · **Reversibility:** safe

### T12 — Changeset

- **Depends on:** T11, T13
- **Covers:** FR-21, AC-23
- **Files:** `.changeset/ui-theme-controller.md` (new)
- **Do:** Read `docs/agent/plans-reference/framework-free-theme-controller/T1-findings.md` first. Write one changeset shaped like `.changeset/code-block.md` (`'@ship-it-ui/ui': patch`, then what a consumer can now do); never `minor` or `major`; none for `@ship-it-ui/next`, whose code does not change. Say: a theme controller with light, dark and system, stored in localStorage or a cookie, applied before paint; `createThemeController`, `getThemeController` and `themeScript` from the new React-free `@ship-it-ui/ui/theme` (not the root); `ThemeScript` (with `nonce`), `useThemeMode`, `ThemeModeControl`, `MenuRadioItem` and the types from `@ship-it-ui/ui`; `destroy()` for test suites; while a controller runs, `useTheme` goes through it and dark is written as `data-theme="dark"` (same styles; a boards move menu gets `data-theme="dark"`), and apps without one see no change; `useTheme` no longer misses an outside change after `setTheme('dark')`; the script's text is new, a Content-Security-Policy hash is computed from `themeScript(options)`, and later changes will be announced. Link `https://ship-it-ops.github.io/ship-it-design/get-started/theme-modes/`. Add one sentence for T13: in forced colours, `SegmentedControl` now shows its checked item and keyboard focus, and highlighted dropdown menu items show an outline (write the words "forced colours").
- **Verify:** `for p in "'@ship-it-ui/ui': patch" "@ship-it-ui/ui/theme" 'data-theme="dark"' "Content-Security-Policy" "useTheme" "destroy()" "forced colours"; do grep -c -F "$p" .changeset/ui-theme-controller.md; done` → prints seven counts, each 1 or more; `{ git diff --name-only 19fd134 -- .changeset; git ls-files -o --exclude-standard .changeset; } | sort -u` → prints exactly `.changeset/ui-theme-controller.md` (no other changeset, none for `@ship-it-ui/next`); `pnpm changeset status` → no minor or major bump (a guard only); `pnpm format:check` → passes
- **Kind:** docs · **Size:** S · **Reversibility:** safe

### T13 — Forced colours: the checked segment, segment focus and the highlighted menu item

- **Depends on:** T7
- **Covers:** FR-22, AC-28
- **Files:** `packages/ui/src/components/SegmentedControl/SegmentedControl.tsx` (modify), `packages/ui/src/components/SegmentedControl/SegmentedControl.test.tsx` (modify), `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx` (modify), `packages/ui/src/components/DropdownMenu/DropdownMenu.test.tsx` (modify)
- **Do:** In forced colours (Windows high contrast) the browser drops backgrounds' author colours and every `box-shadow`, and Tailwind's `ring-*` utilities are box-shadows. So today a checked `SegmentedControl` item (`data-[state=checked]:bg-panel data-[state=checked]:shadow-sm`, `SegmentedControl.tsx`, the `RadixRadio.Item` class list) looks the same as an unchecked one, a focused item (`outline-none` plus `focus-visible:ring-[3px]`) shows no focus, and a highlighted dropdown menu item (`data-[highlighted]:bg-panel-2` in the shared item class list in `DropdownMenu.tsx`, used by every item kind including the `MenuRadioItem` T7 added) shows nothing. `ThemeModeControl` and the docs site's theme menu are built on these, so a high-contrast user cannot see which mode is chosen. Fix it with classes only, and change nothing outside forced colours:
  1. `SegmentedControl` item: add `forced-colors:data-[state=checked]:bg-[Highlight]`, `forced-colors:data-[state=checked]:text-[HighlightText]` and `forced-colors:data-[state=checked]:forced-color-adjust-none` (the system colours keep their meaning; `forced-color-adjust: none` stops the browser forcing them back), and `focus-visible:outline-hidden` next to the existing ring. Tailwind 4's `outline-hidden` draws `outline: 2px solid transparent; outline-offset: 2px` inside `@media (forced-colors: active)`, which forced colours turn into a visible outline; keep the `focus-visible:` prefix, because plain `outline-hidden` would draw a permanent outline on every item there (the note `docs/agent/scars/a-shadow-focus-ring-vanishes-in-forced-colours.md` explains this).
  2. `DropdownMenu` items: in the one shared item class list, add `data-[highlighted]:outline-hidden data-[highlighted]:-outline-offset-2` (the negative offset keeps the outline inside the menu, which hides its overflow). `@ship-it-ui/boards` already adds the same two classes to its own menu items (`packages/boards/src/MoveHandle.tsx`, `MENU_ITEM_FOCUS`); leave that file alone.
  3. Tests, with the class strings written out as literals (never built from a shared constant, so a renamed constant cannot hide a removal): in `SegmentedControl.test.tsx`, an item carries the four classes; in `DropdownMenu.test.tsx`, one item of each kind (`MenuItem`, `MenuCheckboxItem`, `MenuRadioItem`) carries the two. For each test, remove its class once, see the test fail, and put it back; say in your report what you removed.
     Do not touch `ContextMenu` (it has its own item list; out of scope), the boards package, or any colour token. The browser half of AC-28 is the executing session's, not yours.
- **Verify:** `pnpm --filter @ship-it-ui/ui exec vitest run src/components/SegmentedControl src/components/DropdownMenu src/components/ThemeModeControl` → passes; `grep -c "forced-colors:data-\[state=checked\]:bg-\[Highlight\]" packages/ui/src/components/SegmentedControl/SegmentedControl.tsx` → prints 1; `grep -c "data-\[highlighted\]:outline-hidden" packages/ui/src/components/DropdownMenu/DropdownMenu.tsx` → prints 1 or more; `pnpm exec turbo run typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm format:check` → passes.
- **Kind:** code · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: Spike: the subpath build, Node and server imports, hydration, and shared copies"]
  T2["T2: Mode rules and the pre-paint script"]
  T3["T3: The theme controller"]
  T4["T4: Publish the `@ship-it-ui/ui/theme` subpath, and prove the built copies"]
  T5["T5: `useThemeMode`"]
  T6["T6: `ThemeScript`"]
  T7["T7: `ThemeModeControl` and `MenuRadioItem`"]
  T8["T8: `useTheme` goes through a running controller, and sees every outside change"]
  T9["T9: `@ship-it-ui/next` stays as it is: guard tests"]
  T10["T10: The docs site uses the controller"]
  T11["T11: Docs: theme modes, the control, Next.js, and the menu's radio items"]
  T12["T12: Changeset"]
  T13["T13: Forced colours: the checked segment, segment focus and the highlighted menu item"]
  T1 --> T2
  T2 --> T3
  T3 --> T4
  T5 --> T4
  T3 --> T5
  T4 --> T6
  T4 --> T7
  T5 --> T7
  T3 --> T8
  T4 --> T9
  T8 --> T9
  T6 --> T10
  T7 --> T10
  T8 --> T11
  T9 --> T11
  T10 --> T11
  T11 --> T12
  T13 --> T12
  T7 --> T13
```

- Wave 1: T1
- Wave 2: T2
- Wave 3: T3
- Wave 4: T5, T8 (can run in parallel)
- Wave 5: T4
- Wave 6: T6, T7, T9 (can run in parallel)
- Wave 7: T10, T13 (can run in parallel)
- Wave 8: T11
- Wave 9: T12
- Critical path: T1 → T2 → T3 → T5 → T4 → T6 → T10 → T11 → T12

The first three waves are sequential on purpose: the spike decides whether anything is built, and the controller needs the rules and the script it must agree with.

## Open questions

- OQ-1 (non-blocking): the library's default mode when nothing is stored, `'dark'` (after the dark-first decision) or `'system'` (what most theme pickers do). Owner: the maintainer, at approval — default if unanswered: `'dark'`; every app can pass `defaultMode`, and the branded consumer passes its own. Answered 2026-12-15 by the maintainer: "Dark (Recommended)".
- OQ-2 (non-blocking): the docs site's first visit, dark as today or System. Owner: the maintainer, at approval — default if unanswered: dark. Answered 2026-12-15 by the maintainer: "Dark, as today (Recommended)".
- OQ-3 (non-blocking): whether the storage key rule (a string of letters, digits, `_`, `.`, `:` and `-`, 1 to 100 characters, no `__Host-` or `__Secure-` prefix) fits the branded consumer's existing key, and whether its stored values are `light`, `dark` or `system`, so its users keep their choice when it adopts the controller (A-6). Owner: the maintainer, who checks privately; tracked files record only "fits" or "does not fit" — default if unanswered: the rule as written, with the migration recipe the docs give. Answered 2026-12-15 by the planner from the private notes: fits (the key passes the rule, and the stored values are light, dark and system).
- OQ-4 (non-blocking): `SegmentedControl`'s items (and so `ThemeModeControl`'s) and the dropdown menu's items show focus or highlight with a ring or a background only, which forced colours hide (`packages/ui/src/components/SegmentedControl/SegmentedControl.tsx:100`). Whether to fix it in those components. Owner: the maintainer — default if unanswered: a later `ui` change; this plan does not edit them. Answered 2026-12-15 by the maintainer: "Fix it in this plan", so T13 was added (FR-22, AC-28, SC-6).
- OQ-5 (non-blocking): `@ship-it-ui/next` gets no helper for three modes (the review cut a `modes` prop that repeated `ThemeScript`); a Next.js app renders `ThemeScript` and starts the controller in the small client component the docs show. Whether a helper is wanted later. Owner: the maintainer — default if unanswered: none.
- OQ-6 (non-blocking): live cross-tab updates for cookie storage (`BroadcastChannel`), and a `theme-color` helper. Owner: a follow-on — default if unanswered: not built; the docs say what happens and give a recipe.

## Audit

**Before the plan was written**, an independent reviewer challenged the design with a scratch two-entry build; approach A held, with the changes in this plan (one controller per document on `globalThis`, `<html>` only, local and cookie storage, explicit `data-theme="dark"`, live cross-tab sync for localStorage only, `useTheme` delegating, a spike first). Found while writing: no radio item in `DropdownMenu` (F-17, T7 adds one); turbo does not build ui before its own tests (F-11, dist checks in `apps/branded-fixture`); no `@types/jsdom` (F-13, T2 declares the types it uses).

**Review, 2026-12-15, depth standard.** Lenses: executor, grounding, adversary, scope, and security (a script built from a caller's key; CSP), tests (safety rests on parity, dist and byte-identical tests) and ops (a new entry, an `exports` subpath, a lockfile change). 37 raised, 28 after merging: 9 confirmed (1 major), 19 minor, 0 disputed, 0 dropped. All applied:

- grounding-r1-2 (major): no server `data-theme` beside the script in the Next.js docs (T11; risk and edge lines).
- executor-r1-1: one `applyMode` syncs the system listener for every path (T3; AC-7).
- grounding-r1-1: plan formatted; T1 runs `pnpm format:check`.
- adversary-r1-1: `window.__shipItThemeScript` plus a development warning (AC-9); one shared constant in recipes.
- tests-r1-1: hydration checked on the development server (AC-24); production reads React #418.
- tests-r1-2: server renders with a started controller (AC-5, AC-13, AC-15).
- tests-r1-3: start, stop, start tested (AC-5, AC-6).
- tests-r1-4: throwing getters tested; 135 parity cases (AC-4, AC-5).
- ops-r1-1: rollback after publish is fix-forward; a docs-only revert takes T10 with T11's site files.
- scope-r1-1: no `@ship-it-ui/next` change; T9 guard tests only; no next changeset.
- scope-r1-2: functions only from `@ship-it-ui/ui/theme` (FR-10, AC-11).
- scope-r1-3: the Vite plugin runs in `apps/branded-fixture/theme-vite.test.ts` (AC-27, T4).
- scope-r1-5: spike `useTheme` question removed.
- security-r1-1: string check first; resolved values only; `<` escaped (AC-2).
- security-r1-2: both script versions pinned (AC-2).
- security-r1-3: lockfile diff and `pnpm audit` reviewed in T4.
- security-r1-4: A-8 cut; OQ-3 records only "fits" or "does not fit".
- security-r1-5: `__Host-` and `__Secure-` keys throw (AC-2).
- executor-r1-2: assign and restore `window.matchMedia` (conventions).
- executor-r1-3: T2 states its part of FR-1 and FR-10.
- executor-r1-4: `stop()` keeps subscribers (AC-5).
- executor-r1-5: hand-written page loads the controller from its bundle (T11).
- adversary-r1-6: "Moving to the controller" docs; OQ-3 covers stored values.
- adversary-r1-7: `destroy()` (FR-8, AC-9).
- tests-r1-5: T7 tells `''` from `undefined` (AC-15).
- tests-r1-6: AC-23 greps the changeset's content.
- tests-r1-7: both edge lines cite AC-8.
- ops-r1-3: no longer applies.

**Recheck, 2026-12-15.** Of the 15 prior findings rechecked, 14 were resolved and scope-r1-1 partly (a stale summary phrase), now fixed. New: revision-r1-1 (major; Verify checks now compare with `19fd134`, so they hold before the commit, after the cherry-pick and at the final re-run; AC-19, AC-23, T4, T9, T12), revision-r1-2 (major; T1 greps for the stub marker instead of the missing file), and revision-r1-3 to revision-r1-6 (minor; the controller's bad-option tests, restoring the `localStorage` descriptor, stale text and the `storageKey` JSDoc, the `storage: 'cookie'` grep), all fixed. No further recheck (the process's rule).

Linter, 2026-12-15: `lint_plan.py --repo .` → 0 errors, 0 warnings, 12 tasks; Execution order is `--dag` output.

- After the recheck, at approval, the maintainer asked for the forced-colours fix in this plan (OQ-4). The planner added SC-6, FR-22, AC-28 and T13, and made T12 depend on T13. T13 is small and follows an existing note and an existing pattern (`MENU_ITEM_FOCUS` in the boards package); it was checked by the planner and the linter only, not by an independent reviewer.

## Status

2026-12-15, built: 13 of 13 tasks done on `next-release` (commits `f770328` to `1684271`, the fixes after them, then this record), and pushed on the go-ahead the maintainer gave when approving the plan. The maintainer's answers at approval: library default dark (OQ-1), docs-site first visit dark (OQ-2), the forced-colours gap fixed in this plan (OQ-4, which added T13). No pull request is open: the branch carries the other plans of this release, and the maintainer opens it.

Still to be shown, and by whom:

- **A real operating-system switch, Safari and Firefox:** every browser check here ran in Chrome, with `prefers-color-scheme` and forced colours emulated. The maintainer switches the OS appearance with the docs site open on System, and opens it in Safari and Firefox. Safari before 14 gives the media list only `addListener`; the controller falls back to it (tested in jsdom only).
- **Windows high contrast itself:** forced colours were emulated in Chrome, whose `Highlight` is a translucent colour.
- **A real Next.js app with cookie storage or a CSP nonce, a Vite dev server and react-router:** the docs' code for each was compared with the source and typechecked; the Vite plugin ran through Vite's `build()` in the test app; the CSP hash recipe was run in Chrome. None of the three was run as a full app.
- **Screen readers:** the topbar menu (its name, the checked item) and `ThemeModeControl` (three radios, the checked one); only roles, names and states were checked.
- **CI:** it runs on pull requests and on `main`, so it first sees this work on the pull request from `next-release`.

Tasks and their commits (each `Verify` was run by the executor on the branch before the task counted): T1 `f770328` · T2 `4e0eb14` · T3 `e18150d` · T8 `6017f88` · T5 `91c782e` · T4 `83e9c79` · T9 `13717df` · T6 `ac8ecd8` · T7 `f06be6a` · T13 `4ade48c` · T10 `2c71a96` · T11 `a175340` · T12 `1684271`.

Fixes after the tasks: `8536d65` (the two reviews' findings) · `5847c03` (the review of those fixes) · `9f39b1c` (a Mermaid timing test from the previous plan that failed once under the load of every package testing at once; it now takes the fastest of three runs and keeps its 200 ms limit).

Corrections to the plan made while building:

- `6a8ddca`: AC-28's built-CSS check pointed at `_next/static/css/`; Next 16 writes the CSS under `_next/static/chunks/`, and the minified CSS is one line, so a line count could never show the new rule. The check now counts the rule itself.
- The parity table of AC-4 has 255 cases, not 135: the fix round added a throwing `matchMedia`, a non-boolean `matches` and decoy cookies (`xship-it-theme`, `ship-it-theme-x`).
- The refused cookie prefixes: FR-1 and A-6 name `__Host-` and `__Secure-` only; `__Http-` is refused too (fix round).
- Several `Verify` commands use an unquoted `--include=*.ts`, which zsh refuses ("no matches found") before `grep` runs; the executor and the builders ran them under `bash -c`.

The plan linter's remaining two errors and two warnings are of the after-the-build kind: T10 deleted `apps/docs-site/components/shell/ThemeToggle.tsx`, which a card and a fact still name, and T7 and T13 moved the line of `DropdownMenu.tsx` that a fact cites.

Checks:

- **On `1684271`, all thirteen tasks:** `pnpm test:force` 22 of 22 tasks, 4,052 tests (`@ship-it-ui/ui` 2,525); the forced typecheck 23 of 23, lint 23 of 23, a forced build 12 of 12, the format check and a frozen install pass; every task's `Verify` passed again on that commit.
- **On `5847c03`, after every fix:** `pnpm test:force` 22 of 22 tasks, 4,200 tests (`@ship-it-ui/ui` 2,673, `@ship-it-ui/markdown` 484, `@ship-it-ui/boards` 328, `@ship-it-ui/tokens` 322, `@ship-it-ui/shipit` 213, `branded-fixture` 47, `@ship-it-ui/graph-editor` 42, `@ship-it-ui/next` 27, `@ship-it-ui/icons` 25, `@ship-it-ui/cytoscape` 25, `@ship-it-ui/graph-tokens` 11, `@ship-it-ui/map` 3); the forced typecheck 23 of 23, lint 23 of 23, a forced build 12 of 12 and the format check pass; `pnpm changeset status` lists patch bumps only; the built docs hold no "Unknown example" and the same seven "No props metadata"; the lockfile adds no package resolution.
- **Test files that existed before this plan** only gained lines, apart from import lines and the Mermaid timing test (`9f39b1c`).
- **`@ship-it-ui/next`**: no file under `packages/next/src` other than tests changed; `ThemeBootstrap`'s output is pinned byte for byte.

In a browser, on the built docs site (Chrome driven by `playwright-core`; the executor's runs, then two reviewers' and a third for the fixes):

- The topbar menu: Light, Dark and System each change the page and are stored under `theme`; the checked item follows; a reload keeps the choice; with System, an emulated OS change switches the page without a reload; a second tab follows; keyboard: Enter opens, arrows move, Enter chooses and focus returns to the trigger.
- First paint: with `light` stored, a dark OS and 6× CPU slowdown, `data-theme` was `light` 12.7 ms in, before `<body>` was parsed; every screencast frame was light; the topbar icon is right before hydration (after `8536d65`; before it the moon showed until hydration).
- Hydration: 18 loads of the development server (nothing, `light`, `dark` and `system` stored; light and dark OS; three pages) logged no hydration message; with `suppressHydrationWarning` removed from `<html>`, all 18 logged the attribute mismatch.
- Forced colours, light and dark OS: the checked segment is drawn in `Highlight`/`HighlightText`; keyboard focus shows a 2px outline on every segment, the checked one included (CanvasText, after `8536d65`); the highlighted menu item has a 2px outline.
- The CSP hash recipe from the docs: with the right hash the script ran and set the theme; with a wrong one Chrome blocked it.
- axe (wcag2a, wcag2aa, wcag21aa, best-practice) on the two new pages: nothing new.

Reviews, and what each changed:

- **The design challenge**, before the plan was written: the approach held with changes (one controller per page in a `globalThis` slot, the target fixed to `<html>`, `ThemeBootstrap` unchanged, an explicit `start()`, a spike first).
- **The plan review** (seven lenses) and one recheck: 1 major and 8 confirmed minors, then 2 majors about `Verify` commands that could not hold after a commit; all applied. The maintainer then asked for T13, checked by the planner only.
- **Two reviews of the whole change** (code, tests and security with 41 deliberate breaks, 38 caught; browser, accessibility and docs): nothing blocking. Fixed in `8536d65`: `start()` failing where the media list has no `addEventListener` or `matchMedia` throws; the script and the controller reading a non-boolean `matches` differently; tests for the script's cookie matcher and the entry file's React-free guard; `onModeChange` only after a controller stored the mode; the focus outline on the checked segment in forced colours; the topbar icon before hydration; wording.
- **One review of those fixes:** nothing blocking; every fix's test fails with the fix undone. Its small findings were applied by the executor in `5847c03` and checked by tests and Chrome, not reviewed again (by the process's rule): the guard's comment stripping let a `/*` inside a string hide an import, `stop()` could throw inside `start()`'s failure path, the forced-colours outline faded in, and four lines still said "the running controller".

Done differently from the plan:

- **`useTheme` and `useThemeMode` follow any registered controller,** created and not yet started too; the docs say "started or not". A created controller applies and stores `setMode` before `start()`.
- **The pre-paint script's text did not change in the fix round,** so a CSP hash computed from `themeScript(options)` at build time is the one this release ships.
- **The React-free guard** reads imports from the raw source and the client directive only from the file's prologue.

Left open:

- **"flip the theme toggle"** is still the wording on about 76 docs pages; the topbar control is now a menu.
- **`ContextMenu` and `Menubar` items** have the same background-only highlight that vanishes in forced colours; FR-22 covered `SegmentedControl` and the dropdown menu only.
- **The package's type declarations for `require`** point at the ESM `.d.ts`, as the existing `.` and `@ship-it-ui/next/server` entries do; a CommonJS consumer on `node16` resolution gets ESM-typed declarations. A repository-wide change.
- **The docs shell at 375px and 320px** pushes the topbar's menu and every live preview off screen (WCAG 1.4.10); it did before this plan.
- **A store subscriber that throws during `start()`** leaves later subscribers un-notified until the next change (seen in a probe; it was so before the fixes).
- **Cookie storage does not update other tabs live,** and there is no `theme-color` helper (OQ-6); the docs give a recipe.

Follow-ups, 2026-12-15: the maintainer asked for the items left open above to be completed ("go ahead and complete the items you left open"), and gave the push go-ahead. Done on `next-release`, each verified on the branch, then one review of the batch (nothing blocking):

- **The theme wording:** the 76 component pages, the colour page and the script that writes the pages now point at the Theme menu (`ec2fa6b`).
- **Forced colours in other menus and lists:** ContextMenu, Menubar and Select show the highlighted item with an outline; Combobox and CommandPalette show the active option with one; Tree underlines the selected item's label, so selection never looks like focus (`84c79f2`).
- **CommonJS type declarations:** every package that ships CommonJS gives `require` its `.d.cts` file, for 13 entries in 10 packages; a test type-checks a CommonJS and an ES consumer on `node16` resolution, which failed on the old entries with TS1471 (`175e29b`).
- **The controller:** every store subscriber is told even if one throws (the first error is rethrown after); cookie storage now updates other tabs live through `BroadcastChannel`; `syncThemeColor` keeps `<meta name="theme-color">` in step (`9190a58`).
- **The docs site at phone widths:** below `md` the sidebar moves into a navigation drawer, the topbar fits at 320px, previews and props tables scroll inside themselves, and prose wraps; at 1280px the page is pixel-identical to before; no page of 149 scrolls sideways at 320 or 375 (`76b4eff`, `359e410`).

A full test run then failed once on a `CopyButton` test from the previous plan, which read the announcement on the line after the click while every package's tests ran at once; it now waits for it (`355e161`), and two more full runs passed. The review of the batch found nothing blocking; its small findings were fixed in the next commit (Tree's keyboard focus shown in forced colours, the follow-ups changeset reworded, a note on media-scoped `theme-color` tags). Still open after the follow-ups: the package-type test checks the built files only for the packages the test app's test builds first (ui, tokens, icons, boards), so a missing `.d.cts` in another package is not caught before publishing; focus rings drawn only as a shadow (the house pattern on `Button`, the Select and Menubar triggers, the Combobox input) still vanish in forced colours, as the note `a-shadow-focus-ring-vanishes-in-forced-colours` records; the search dialog is about 700px tall at every width.

## Related

- [branded-consumer-support-handoff](../status/branded-consumer-support-handoff.md): the hand-off; this is its last item
- [branded-consumer-theming-and-links](branded-consumer-theming-and-links.md): the first plan, which left the theme controller as a follow-on; [boards-and-markdown-packages](boards-and-markdown-packages.md): the plan before this one, whose conventions this one adapts
- [ssr-rsc-support-strategy](../decisions/ssr-rsc-support-strategy.md), [dark-first-oklch-theming](../decisions/dark-first-oklch-theming.md), [nested-theme-scopes-over-inverse-tokens](../decisions/nested-theme-scopes-over-inverse-tokens.md), [v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md), [new-components-default-labels-follow-the-voice-guide](../decisions/new-components-default-labels-follow-the-voice-guide.md): decisions the cards follow
- [hydration-theme-mismatch](../scars/hydration-theme-mismatch.md), [jsdom-has-no-matchmedia](../scars/jsdom-has-no-matchmedia.md), [react-hooks-v7-set-state-in-effect-false-positives](../scars/react-hooks-v7-set-state-in-effect-false-positives.md), [a-shadow-focus-ring-vanishes-in-forced-colours](../scars/a-shadow-focus-ring-vanishes-in-forced-colours.md), [docs-page-styles-and-broken-examples-pass-the-build](../scars/docs-page-styles-and-broken-examples-pass-the-build.md), [docs-props-data-is-stale-after-a-cached-build](../scars/docs-props-data-is-stale-after-a-cached-build.md), [git-stash-is-shared-by-every-worktree](../scars/git-stash-is-shared-by-every-worktree.md), [two-copies-of-radix-focus-internals-loop-forever](../scars/two-copies-of-radix-focus-internals-loop-forever.md): traps the cards name
- [no-signature-in-commits](../instructions/no-signature-in-commits.md): the standing instruction on commit messages

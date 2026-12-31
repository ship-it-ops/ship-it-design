---
type: plan
status: completed
approval: approved
created: 2026-12-30
updated: 2026-12-30
summary: Packages that install on a strict layout and that a bundler can trim. A CI check installs the packed tarballs outside the workspace and builds an app from them; ui ships one file per module behind an explicit client root; ui imports only the glyphs it draws; a stylesheet entry without fonts, a dependency-free test-setup entry, a tailwindcss peer, icon licence notices, a first-app guide.
author: claude-opus-5-6
tags: [packaging, bundle-size, icons, ci, rsc, docs]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@61df708
---

# Plan: Packages that install cleanly and that a bundler can trim

## Summary

An app that imports one `Button` from `@ship-it-ui/ui` ships 383.8 kB of gzipped JavaScript, of which React is 67. Nothing in this repository notices, because no check installs the packages the way an app does. This plan adds that check first, then builds `ui` as one file per module behind a root that names every export, and lets `ui` import only the glyphs it draws. A prototype of that brings the same page to 76.8 kB, and `'use client'` and what a server component may do stay as they are. Beside it come four small additions (a stylesheet without fonts, a test-setup entry, licence notices for the icons, a guide written from the app the check builds) and a declared `tailwindcss` peer. The biggest risk is an app or tool that depended on the shape of `dist`. Done when the packed-app check passes, with both of its size budgets.

## Context

- **Problem:** `ui` is one JavaScript file with hundreds of calls and property writes that run as it loads, so a bundler keeps all of it, all of Radix and all 635 icons. The published stylesheet imports `tailwindcss`, which `ui` does not declare. An app that uses its own fonts still ships 20 font files. An app that tests with jsdom has to find out for itself which browser functions to stub. The icons come from four sets with four licences, and the package carries none of them.
- **Why now:** a branded consumer moving onto the packages measured its bundle and its installs, and asked for these.
- **Request:** the next step in the hand-off note `docs/agent/status/consumer-requests-december-2026-programme.md`: "a packed-install job on a strict layout first, then a build a bundler can trim (a spike chooses between marking calls pure and one file per module …), icons split additively, a stylesheet entry without fonts, a dependency-free test-setup entry, licences, an upgrade page, a start-to-finish guide."

## Success criteria

- SC-1: A CI job packs the packages, installs the tarballs under a strict pnpm layout outside the workspace, and type-checks, tests and builds an app with Vite 8. It publishes nothing and has no secret. (stated)
- SC-2: A page that imports only `Button` from the package root is under 100 kB gzipped, React included, with Vite's default settings. A page with one `Alert`, which draws icons, is too. (first stated, second inferred: it is what shows that the icons are split)
- SC-3: `'use client'` and the rules for server components in [ssr-rsc-support-strategy](../decisions/ssr-rsc-support-strategy.md) hold as today: every export of the root that is a client reference in a server component stays one. (stated)
- SC-4: Every name the packages export today keeps working, the icons package root keeps all 635 icons, and every subpath that resolves today still does. (stated)
- SC-5: An app can take the stylesheet without the five font families, set up jsdom with one import that brings no dependency, and find the licence of every icon set inside the icons package. (stated)
- SC-6: The docs take a reader from an empty folder to a themed page with router links, the theme script and a test, with code that the job in SC-1 builds; and say how a fix for a vulnerable dependency reaches an app. (stated)

## Non-goals

- Trimming `shipit`, `map`, `graph-editor` and `cytoscape`. They look icons up by name while running, and nobody has asked. `boards` and `markdown` keep their one-file builds, and each only stops pulling in the whole icon set.
- Smaller output for an app that uses `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` or `IconGlyph`: they look icons up by name, so all 635 ship, about 180 kB gzipped, even when no icon is passed. Taking an element instead of a name is another plan's work.
- Peer ranges between the packages: declined until 1.0.
- Deep import paths such as `@ship-it-ui/ui/components/Button`. The files are not in `exports`, and stay private.
- Splitting the CommonJS build. Bundlers read the ES modules, and a second module graph would give an app two copies of every context.
- Moving the repository itself off `node-linker=hoisted`.

## Constraints

- No export, prop or prop value is renamed or removed ([prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md)).
- Every changeset is a `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)); internal peers stay exact ([internal-dep-cascade-on-publish](../decisions/internal-dep-cascade-on-publish.md)).
- The new job gets `contents: read` only: no `id-token`, no secret, no publish command.
- The repository is public: tracked files say "a branded consumer" and carry no request numbers. No commit signature; stage by path; no `git stash`.

## Facts and assumptions

Every measurement was made on 2026-12-30 with the source of `61df708`, in a copy outside the repository: packed tarballs, pnpm 9.12.0 or 11.3.0 with the isolated layout, React 19.3.1. Sizes are gzip, 1 kB = 1000 bytes, and count every JavaScript file the page loads.

### Facts

- F-1: ran: Vite 8.4.6 with default settings, today's packages → React and a plain `<button>` 67.3 kB; one `Button` 383.8; one `Alert` 383.8; a small form (`Button`, `Dialog`, `Field`, `Input`, `Select`, `ToastProvider`) 385.8; one `IconGlyph` 248.0.
- F-2: ran: the two candidate builds in the same app and in Next.js 16.5.3 → the tables under Approach.
- F-3: ran: marking every call that runs as `ui` loads, and nothing else → 383.4 kB. The 149 `X.displayName = …` statements, `toast.dismiss = …` and `PriceBreakdown.Line = …` are writes a bundler must keep. With only six of these left the page is still 277.0.
- F-4: ran: a Next.js build with a root that says `'use client'` and has `export *` → webpack stops with "It's currently unsupported to use "export \*" in a client boundary"; Turbopack builds, and trims nothing.
- F-5: ran: esbuild with one entry per source file and relative imports left as imports → `'use client'` is in the output of exactly the files that have it in the source, with no plugin.
- F-6: the ES build is one bundle for two entries, and `treeshake` is off to keep the directive — evidence: `packages/ui/tsup.config.ts:5`, `packages/ui/tsup.config.ts:15`.
- F-7: ran: the ui, `shipit`, `boards`, `markdown`, `next`, `map`, `graph-editor` and `cytoscape` tests against the prototype build → all pass. Seven tests of `apps/branded-fixture` fail, among them all that look for a class in the compiled stylesheet, because the test reads only the top level of `dist` — evidence: `apps/branded-fixture/fixture.test.ts:128`.
- F-8: a fixture test requires the built root to start with `'use client';`, and another to import `react`, which a root of re-exports does not — evidence: `apps/branded-fixture/theme.test.ts:106`, `apps/branded-fixture/theme.test.ts:111`.
- F-9: ran: the docs site built on the prototype → builds, and `picker-check.mjs`, `overlay-check.mjs` and `layout-check.mjs` print 10, 14 and 13 `ok` and nothing else.
- F-10: ran: the stylesheet compiled from the prototype's `dist` and from today's → the same bytes. With the five font imports moved to a file of their own → the same bytes again; without them → identical apart from 20 `@font-face` rules, and no `woff2` file instead of 20 (384 kB).
- F-11: icons are one object looked up by name — evidence: `packages/icons/src/IconGlyph.tsx:56`. ran: a count of the manifest → 393 glyphs and 242 logos; sets: Lucide 330, Simple Icons 247, Phosphor 45, Solar 13.
- F-12: ran: every glyph as an export of one generated module, every logo of a second, and the root's object built from both → 635 icons in the root as before; one glyph name, `package`, is a reserved word and needs `export { packageGlyph as package }`. The page with one `IconGlyph` goes from 248.0 to 249.7 kB.
- F-13: `ui` declares `tailwindcss` for development only, and its stylesheet imports it — evidence: `packages/ui/package.json:130`, `packages/ui/src/styles/globals.base.css:19`. ran: a scan of the imports in every built package → this is the only undeclared one.
- F-14: ran: an app without `tailwindcss` of its own → builds under pnpm's default layout, and fails in Vite with `hoist=false`. With the peer declared, an app that has none stops at install: `ERR_PNPM_PEER_DEP_ISSUES … missing peer tailwindcss`. pnpm does not report it when another direct dependency brings the package along, so the install alone is not a check.
- F-15: ran: jsdom 31.3.0 → no `ResizeObserver`, `IntersectionObserver`, `scrollIntoView` or `scrollTo`; jsdom 29 and 30 also have no `hasPointerCapture`. Without stubs, opening a `Select` and rendering a `Slider` throw. The repository's own setup needs vitest and Testing Library — evidence: `packages/ui/src/test/setup.ts:1`.
- F-16: ran: jsdom 30.0.0, 30.0.1, 30.1.0, 30.1.1, 30.1.2, 30.1.3 and 31.x → only 30.1.0 sends `blur` to `window` when focus moves after a focused element was removed, and a `Select` closes as it opens. A filter that stops every `blur` with a `relatedTarget` cures it and breaks ordinary blur events: two ui tests fail. One that stops it only when the target is not a node cures it, and all 3,473 ui tests pass.
- F-17: ran: `npm pack simple-icons@16.42.0`, its `data/simple-icons.json` and `DISCLAIMER.md` → the set is CC0, single icons need not be. Of the icons used here 15 declare another licence, and one, `vue`, declares CC BY-NC-SA 4.0 — evidence: `packages/icons/src/icon-manifest.ts:672`. 21 of the names used are no longer in the set, so nothing states a licence for them.
- F-18: the automatic review of a pull request is skipped when that pull request changes `ci.yml` — evidence: `.github/workflows/ci.yml:183`.
- F-19: ran: `changeset version` in a copy with a patch for `icons` → every package gets a patch version, although icons is a peer of `ui`.
- F-20: ran: `pnpm install --no-frozen-lockfile` in an app with a lock file and a changed tarball → every other version stays as locked. With `--frozen-lockfile` it stops on the tarball's checksum.
- F-21: ran: `ls` and `grep -rn tree-shak` over the docs pages → the upgrade page exists, with the promise and the upgrade steps, and the install page no longer calls the package tree-shakeable — evidence: `apps/docs-site/app/(docs)/get-started/upgrading/page.mdx:1`, `apps/docs-site/app/(docs)/get-started/installation/page.mdx:14`.
- F-22: ran: `import('@ship-it-ui/ui')` in Node → about 100 ms with one file per module, 64 with one bundle.
- F-23: ran: `turbo run build`, `pnpm install` and `vite build`, on this machine → building all packages uncached takes 9 s, installing the app 1 to 5 s, building it under 1 s. Not timed on a CI runner.

### Assumptions

- A-1: two tsup configurations in one file, both without `clean`, write the module build and the CommonJS build side by side, declarations included. The prototype built them in two runs and copied them together. If wrong, the build script runs tsup twice. Settled by T4.
- A-2: no app reads `dist/index.js` by path. `exports` hides it, so only a tool that bypasses `exports` could. If wrong, that tool's path breaks and the changeset tells its owner why. Not settled by a task; accepted.

## Approach

One `Button`, or one `Alert`, from the root, with the icon split of T2 and T3 in both columns on the right:

| Bundler, default settings | Today | Calls marked pure, writes folded in | One file per module, explicit client root |
| ------------------------- | ----- | ----------------------------------- | ----------------------------------------- |
| Vite 8.4.6, `Button`      | 383.8 | 77.0                                | 76.8                                      |
| Vite 8.4.6, `Alert`       | 383.8 | 76.0                                | 75.9                                      |
| Vite 8.4.6, small form    | 385.8 | 123.4                               | 123.7                                     |
| Vite 7.3.8, `Button`      | 393.5 | 79.1                                | 79.0                                      |
| esbuild, `Button`         | 403.5 | 81.5                                | 78.8                                      |

A server page in Next.js 16.5.3 with one `Button`; the same page with a plain button is 136.8 with Turbopack and 134.6 with webpack:

| Bundler   | Today | Marked pure | Per module, root without `'use client'` | Per module, explicit client root |
| --------- | ----- | ----------- | --------------------------------------- | -------------------------------- |
| Turbopack | 453.9 | 391.4       | 146.8 (`Alert` page: 480.8)             | 147.7 (`Alert` page: 147.7)      |
| webpack   | 457.2 | 415.3       | 490.1                                   | 145.8                            |

- **Chosen:** one file per module, with a generated root that starts with `'use client'` and names each export and the file it comes from. **Deciding factor:** it is the only candidate that is small in Next.js as well as in Vite.
- **Marking calls pure:** rejected. It meets the target in Vite, but not by marking alone (F-3): every property write has to be folded into its call too, one that is missed brings back up to 200 kB, and Next.js still ships 391 kB. It would keep `'use client'` and the server rules as they are.
- **A root without `'use client'`:** rejected. Server code could then call `cn`, `toIsoString` and three other exports, which is an improvement, but the page is worse than today with webpack and for any page Turbopack does not manage to trim (480.8), and `Heading` and three others would silently become server components.
- **Icons:** one export per glyph in a generated module, not one file per glyph. An unused constant is dropped by all the bundlers above, so the result is the same, with 8 files instead of about 2,500, and an app reads one file, not hundreds, in its tests.
- **The job:** a workflow of its own, not a job in `ci.yml`, because of F-18, and so that it runs only for pull requests that can change its result.
- **Builds on:** `esbuild` through tsup, the drift test in `packages/icons/scripts/build-icon-data.test.ts`, the checks-in-a-folder pattern of `apps/docs-site/scripts/layout-checks`.

### Visible changes

- V-1: an app's bundle holds only the components it uses, and the glyphs they draw. No code changes. An app that uses `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` or `IconGlyph` still gets every icon, about 180 kB gzipped, even when it passes none: a page with one `Accordion` is 268.9 kB.
- V-2: `ui` declares `tailwindcss` 4.1 or later as a peer. An app without it, which already failed to build or worked by luck, is told at install.
- V-3: `dist` of `ui` holds about 510 files instead of 16, and loading the whole package in Node takes about 35 ms longer.

Everything else is an addition.

## Risks and rollback

- R-1: a new component or an `export *` in a leaf leaves the root with a missing name. The root is generated, and T4's test compares its names with those of the CommonJS build.
- R-2: a later change makes the bundle grow again without anyone noticing. T4's budget check runs on every pull request that touches a package.
- R-3: `ui` starts importing `IconGlyph` in one more place, and every app pays 180 kB for it. T3's test lists the five files that may.
- R-4: the packed-app job fails for a reason outside the pull request, such as a release of a dependency. Its versions are exact and its lock file is committed (F-20).
- **Rollback:** one commit per task. T4 alone brings the old bundle back when reverted. A released version stays installable, so an app can stay on it.

## Specification

### Requirements

- FR-1: A script packs every published package, installs the tarballs in a copy of a small app outside the repository, and runs the checks in a folder; a workflow runs it. (SC-1)
- FR-2: `ui` declares `tailwindcss` as a peer, and a check finds any import a package does not declare. (SC-1)
- FR-3: `@ship-it-ui/icons` offers `./glyph`, `./glyphs` and `./logos`; its root is unchanged. (SC-2, SC-4)
- FR-4: `ui`, `boards` and `markdown` import the glyphs they draw, one by one. (SC-2)
- FR-5: `ui` publishes one ES module per source file and a generated client root; CommonJS, declarations and every subpath stay. (SC-2, SC-3, SC-4)
- FR-6: `@ship-it-ui/ui/styles/globals.no-fonts.css`. (SC-5)
- FR-7: `@ship-it-ui/ui/test-setup`, without a dependency. (SC-5)
- FR-8: The icons package carries a generated notices file for its four sets. (SC-5)
- FR-9: A guide whose code is the packed app's, and the way a dependency's fix reaches an app. (SC-6)

### Acceptance criteria

- AC-1 (FR-1): `node fixtures/packed-app/run.mjs` exits 0 and prints `ok` for each check; with a type error planted in the app it exits 1.
- AC-2 (FR-2): `node fixtures/packed-app/run.mjs --only declared` prints `ok`, and before the peer was added it printed `FAIL declared` with `@ship-it-ui/ui` and `tailwindcss`.
- AC-3 (FR-3): a drift test regenerates both icon modules; a test finds all 635 icons in the root's `iconData`, each the same object as its export.
- AC-4 (FR-4): a test finds a value import from the root of `@ship-it-ui/icons` in exactly five files of `ui`.
- AC-5 (FR-5): `node fixtures/packed-app/run.mjs --only size` prints both pages under 100 kB, and failed before the change.
- AC-6 (FR-5): fixture tests show that the root starts with `'use client';`, has no `export *`, has the names of the CommonJS root, and that each other built file has the directive exactly when its source has.
- AC-7 (FR-6): a test compiles both stylesheets and finds the same CSS apart from `@font-face`.
- AC-8 (FR-7): `pnpm exec turbo run test --filter=@ship-it-ui/ui --filter=branded-fixture` passes, with tests that show each stub, the blur filter in both directions, and that the built entry imports nothing.
- AC-9 (FR-8): a drift test regenerates the notices; `run.mjs --only contents` finds the file in the tarball.
- AC-10 (FR-9): `run.mjs --only guide` finds each file shown in the guide in the packed app, word for word.

### Non-functional targets

- 100 kB gzip for each of the two pages, React included: the consumer's figure, and 23 kB above what the prototype measures.
- The job: one runner, one Node version, stopped after 10 minutes.

### Interfaces and data shapes

```ts
// @ship-it-ui/icons/glyph
export interface GlyphProps extends Omit<SVGAttributes<SVGSVGElement>, 'children'> {
  icon: IconData;
  size?: number | string; // default '1em', as IconGlyph
  label?: string;
}
export const Glyph: ForwardRefExoticComponent<GlyphProps & RefAttributes<SVGSVGElement>>;

// @ship-it-ui/icons/glyphs and @ship-it-ui/icons/logos: one IconData per name in the manifest
export const caretDown: IconData;
```

`@ship-it-ui/ui/test-setup` exports nothing: importing it adds what is missing. `@ship-it-ui/ui/styles/globals.no-fonts.css` takes the place of `globals.css`.

### Edge cases

- **An app that uses `IconGlyph` as well:** the root's icons are the same objects as the exports, so no icon is shipped twice (AC-3).
- **An app that loads the CommonJS build:** as today, one bundle; out of scope.
- **An app on Next.js with webpack:** covered by the final check, not by CI.
- **A test environment that already has a stub, or a later jsdom that has the function:** the setup leaves it alone (AC-8).
- **`test-setup` imported where there is no `window`:** does nothing to it and does not throw (AC-8).
- **A logo whose name is also a glyph's, such as `github`:** the two come from different modules.
- **An app that takes the stylesheet without fonts and loads none:** text falls to the next family in the stack; T5 says so in the docs.

## Verification

- **Setup:** `pnpm install --frozen-lockfile`. The packed app needs the npm registry.
- **Commands:** `pnpm exec turbo run build test typecheck lint` and `pnpm format:check` — defined in `package.json`.
- **Baseline:** in the copy at `61df708`: 11 of 11 package builds pass; ui 159 files and 3,473 tests pass; `apps/branded-fixture` 83 pass. Lint was not run.
- **Final check:** `pnpm exec turbo run build test typecheck lint --force` → passes; `node fixtures/packed-app/run.mjs` → every line `ok` (SC-1, SC-2, SC-5, SC-6); the four Chrome scripts of `apps/docs-site/scripts` → every line `ok`; `pnpm exec changeset status` → nothing above `patch`. SC-3 and SC-4 by AC-3 and AC-6, and once by the executor: a Next.js 16 app outside the repository, from the packed tarballs, with one server page that renders `Button`; `next build` and `next build --webpack` each load no more than 160 kB of gzipped JavaScript for it, and a server page that calls `cn()` fails as it does today.
- **By a person:** the first run of the workflow on the pull request, for its time on a runner.

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root; run any command with an unquoted glob or a loop under `bash -c '…'`.
- Tests need built dependencies: `pnpm exec turbo run test --filter=<package>` builds them first. Do not run a docs build and the ui tests as two commands at once: both write `packages/ui/dist`. The computer is shared: add `--concurrency=3` to turbo.
- Tests use vitest with explicit imports. Write the new test or check first, run it on the unchanged code, and put its failure in your report. Never loosen what a check requires to make it pass.
- The packed app lives in `fixtures/packed-app` (from T1): `app/` is the app, `run.mjs` packs and installs, and each file in `checks/` is one check that `run.mjs` finds by itself. It is not a workspace package. Run one check with `node fixtures/packed-app/run.mjs --only <name>`.
- A published subpath is added to `exports` with `import` and `require`, each with `types` and `default`, like `./theme` in `packages/ui/package.json`. Remove or rename no export or subpath.
- A generated file that is committed starts with "AUTO-GENERATED by <script>", is formatted with the repository's Prettier configuration, and has a drift test beside its generator, like `packages/icons/scripts/build-icon-data.test.ts`.
- A changeset is a new file `.changeset/<name>.md`: `---`, one line `'<package>': patch` per package, `---`, a blank line, then plain sentences for someone using the package. Start a visible change with "Behaviour change:".
- The repository is public: name no consumer and no request number. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- Add no dependency to a published package except the peer in T1. Format what you touch: `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it. Do not edit `docs/agent/`, `.private/` or files outside your card. Stage by path; never `git add -A` or `git add .`; never `git stash`.
- Publish nothing: no `npm publish`, no `changeset publish`, no `changeset version`.

### T1 — The packed app, its workflow and the tailwindcss peer

- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1, AC-2
- **Files:** `fixtures/packed-app/run.mjs` (new), `fixtures/packed-app/README.md` (new), `fixtures/packed-app/checks/declared.mjs` (new), `fixtures/packed-app/checks/types.mjs` (new), `fixtures/packed-app/checks/build.mjs` (new), `fixtures/packed-app/checks/contents.mjs` (new), `fixtures/packed-app/app/package.json` (new), `fixtures/packed-app/app/pnpm-lock.yaml` (new), `fixtures/packed-app/app/.npmrc` (new), `fixtures/packed-app/app/tsconfig.json` (new), `fixtures/packed-app/app/vite.config.ts` (new), `fixtures/packed-app/app/index.html` (new), `fixtures/packed-app/app/src/main.tsx` (new), `fixtures/packed-app/app/src/app.css` (new), `.github/workflows/packed-install.yml` (new), `.github/PIPELINES.md` (modify), `packages/ui/package.json` (modify), `pnpm-lock.yaml` (modify), `.changeset/tailwindcss-is-a-peer.md` (new)
- **Do:**
  - `run.mjs` is plain Node with no dependency. It (1) runs `pnpm exec turbo run build --filter='./packages/*' --concurrency=3`, unless it is given `--no-build`; (2) reads every `packages/*/package.json` that is not `private` and runs `pnpm pack` for it into a new folder under the system's temporary folder; (3) copies `app/` beside the tarballs, puts them in its `tarballs/` folder under constant names (`ui.tgz`), and runs `pnpm install --ignore-workspace --no-frozen-lockfile --ignore-scripts` there; (4) runs each module of `checks/`, or those named after `--only`, separated by commas, in the order of their names; (5) removes the folder, unless given `--keep`. The temporary folder must be outside the repository, or pnpm finds the workspace. A check exports `name` and an async `run({ appDir, packages, repoRoot })`, where `packages` lists for each package its name, its manifest as packed and the folder its tarball was unpacked into; it throws to fail. Print `ok <name>` or `FAIL <name>` and the reason, run the remaining checks after a failure, and exit 1 if one failed. It never runs `publish`.
  - The app's manifest, `fixtures/packed-app/app/package.json`: private, `"packageManager": "pnpm@9.12.0"`, `@ship-it-ui/ui`, `icons` and `tokens` as `file:tarballs/<name>.tgz`, and exact versions of `react`, `react-dom` 19.3.1, `vite` 8.4.6, `@vitejs/plugin-react` 6.4.0, `tailwindcss` and `@tailwindcss/vite` 4.3.5, `typescript` 5.9.3 and the React types. `.npmrc`: `node-linker=isolated`, `hoist=false`, `strict-peer-dependencies=true`, `auto-install-peers=false`. Commit the lock file the first run writes: `--no-frozen-lockfile` keeps every version in it and takes the new tarballs, whose checksums change with each build, while `--frozen-lockfile` would stop on them.
  - The app's `tsconfig.json` sets `"skipLibCheck": false`, so that `types` checks the packed declarations. The app imports `app.css`, which holds `@import '@ship-it-ui/ui/styles/globals.css';`, and renders a `Button`.
  - `declared`: for every packed package, each package name imported by its `.js`, `.d.ts` and `.css` files is in its `dependencies` or `peerDependencies`, is its own name or is a Node built-in. Find the imports of scripts with `ts.preProcessFile` from the repository's `typescript`, and those of stylesheets from their `@import` lines with comments removed. Leave out `mermaid-frame/frame.js`, a finished bundle. Today it finds one: `tailwindcss`, in `ui`. Show that failure first.
  - `types` runs `tsc --noEmit` in the app; `build` runs `vite build` there and requires a rule for `.bg-primary` in the CSS it writes; `contents` requires `LICENSE` and `CHANGELOG.md` in every tarball, `README.md` in every tarball except those of `cytoscape`, `graph-tokens`, `map` and `next`, which have none today (a named list in the check, which also fails when a listed package has gained one), and no `workspace:` range in a packed manifest.
  - `packages/ui/package.json`: add `"tailwindcss": "^4.1.0"` to `peerDependencies`; it stays in `devDependencies`. 4.1 is the lowest version the install page names. Run `pnpm install` so that the lock file follows.
  - `packed-install.yml`: named "Packed install"; on `workflow_dispatch` and on `pull_request` with `paths` `packages/**`, `fixtures/packed-app/**`, `pnpm-lock.yaml`, `.github/actions/setup/**` and its own file; `permissions: contents: read` and nothing more; a concurrency group per ref that cancels a running one; one job on `ubuntu-latest` with `timeout-minutes: 10`: checkout, `./.github/actions/setup`, `node fixtures/packed-app/run.mjs`. Pin the checkout action by the same commit and comment as `.github/workflows/ci.yml`. Do not touch `ci.yml`. Say in a comment why it is a file of its own: the automatic review skips a pull request that changes `ci.yml`.
  - `PIPELINES.md`: a row in the topology table, the command under "Local equivalents", and one sentence on the committed lock file: after changing a version in the app, run the script with `--keep` and copy the lock file back. `README.md` in the fixture says the same in a few lines, and how to add a check.
  - The changeset is for `ui`: "Behaviour change:" Tailwind CSS 4.1 or later is now a declared peer dependency, so a package manager reports it when it is missing.
- **Verify:** `node fixtures/packed-app/run.mjs` → `ok` for `build`, `contents`, `declared` and `types`, exit code 0; `pnpm exec turbo run test --filter=@ship-it-ui/ui --concurrency=3 && pnpm format:check` → passes. In your report: the `FAIL declared` line from before the peer, and the exit code with a type error planted in `main.tsx`.
- **Kind:** infra · **Size:** M · **Reversibility:** safe

### T2 — One export per glyph and per logo

- **Depends on:** none
- **Covers:** FR-3, AC-3
- **Files:** `packages/icons/scripts/build-icon-data.ts` (modify), `packages/icons/scripts/build-icon-data.test.ts` (modify), `packages/icons/src/icon-data.ts` (modify), `packages/icons/src/types.ts` (new), `packages/icons/src/glyphs.ts` (new), `packages/icons/src/logos.ts` (new), `packages/icons/src/glyph.tsx` (new), `packages/icons/src/glyph.test.tsx` (new), `packages/icons/src/IconGlyph.tsx` (modify), `packages/icons/src/index.ts` (modify), `packages/icons/tsup.config.ts` (modify), `packages/icons/package.json` (modify), `packages/icons/README.md` (modify), `apps/docs-site/app/(docs)/foundations/iconography/page.mdx` (modify), `.changeset/one-import-per-icon.md` (new)
- **Do:**
  - The generator writes three committed files in place of one. `glyphs.ts`: `export const <name>: IconData = { … };` for each name in `glyphManifest`; `logos.ts`: the same for `logoManifest`; `icon-data.ts`: `iconData`, one object built from both, with the keys it has today (`name` and `logo:name`) in today's order. An app that uses both the object and an export must get the same object once. Move the `IconData` interface to `types.ts`, and keep exporting it from `icon-data.ts`.
  - A name that is a reserved word (today only `package`) is written `const packageGlyph: IconData = …; export { packageGlyph as package };`. The generator does this for any reserved word, and throws for a name that is not an identifier.
  - Every export must be a plain object literal, with no call around it, so that a bundler can drop the ones nobody imports.
  - `glyph.tsx`: `Glyph`, a `forwardRef` component marked `/* @__PURE__ */`, with the props `icon` (an `IconData`), `size` (default `'1em'`), `label` and the attributes of an `<svg>`. It draws exactly what `IconGlyph` draws for a known name: the same attributes, style, `<title>` and `<g>`. `IconGlyph.tsx` keeps its lookup and its text for an unknown name, and draws a known one through `Glyph`, so the markup exists once. Its tests must pass unchanged. No `displayName` statement on `Glyph`: name the inner function instead.
  - `tsup.config.ts` gets the entries `src/glyph.tsx`, `src/glyphs.ts` and `src/logos.ts`; `package.json` the subpaths `./glyph`, `./glyphs` and `./logos`. Export `Glyph` and `GlyphProps` from the root too. The root keeps every export and all 635 icons.
  - Tests: the byte-for-byte drift test covers the three files; `iconData` has 635 keys, and each value is the same object (`toBe`) as its export; `Glyph` and `IconGlyph` give the same HTML for a labelled and an unlabelled icon.
  - Docs, in the README and the iconography page: `IconGlyph` when a name comes from data; `import { Glyph } from '@ship-it-ui/icons/glyph'` with `import { caretDown } from '@ship-it-ui/icons/glyphs'` when it is known, which ships only that icon; and that one `IconGlyph` ships all of them, about 180 kB gzipped.
- **Verify:** `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/icons --concurrency=3` → passes; `node -e "const g=require('./packages/icons/dist/glyphs.cjs'),l=require('./packages/icons/dist/logos.cjs'),r=require('./packages/icons/dist/index.cjs');console.log(Object.keys(g).length,Object.keys(l).length,Object.keys(r.iconData).length)"` → `393 242 635`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T3 — The components import the glyphs they draw

- **Depends on:** T2
- **Covers:** FR-4, AC-4
- **Files:** `packages/ui/src/components/Accordion/Accordion.tsx` (modify), `packages/ui/src/components/BackLink/BackLink.tsx` (modify), `packages/ui/src/components/CopyButton/CopyButton.tsx` (modify), `packages/ui/src/components/Dialog/Dialog.tsx` (modify), `packages/ui/src/components/Dialog/Drawer.tsx` (modify), `packages/ui/src/components/DropdownMenu/DropdownMenu.tsx` (modify), `packages/ui/src/components/Input/PasswordInput.tsx` (modify), `packages/ui/src/components/NumberInput/NumberInput.tsx` (modify), `packages/ui/src/components/Rating/Rating.tsx` (modify), `packages/ui/src/components/Select/Select.tsx` (modify), `packages/ui/src/components/TextLink/TextLink.tsx` (modify), `packages/ui/src/components/Toast/Toast.tsx` (modify), `packages/ui/src/patterns/Alert/Alert.tsx` (modify), `packages/ui/src/patterns/AppShell/AppShell.tsx` (modify), `packages/ui/src/patterns/Banner/Banner.tsx` (modify), `packages/ui/src/patterns/Carousel/Carousel.tsx` (modify), `packages/ui/src/patterns/Combobox/Combobox.tsx` (modify), `packages/ui/src/patterns/ComparisonTable/ComparisonTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTableSortSelect.tsx` (modify), `packages/ui/src/patterns/DateRangePicker/DateRangePicker.tsx` (modify), `packages/ui/src/patterns/ErrorState/ErrorState.tsx` (modify), `packages/ui/src/patterns/Lightbox/Lightbox.tsx` (modify), `packages/ui/src/patterns/ListingCard/ListingCard.tsx` (modify), `packages/ui/src/patterns/ListingDetail/ListingDetail.tsx` (modify), `packages/ui/src/patterns/ReviewCard/ReviewCard.tsx` (modify), `packages/ui/src/icon-imports.test.ts` (new), `packages/boards/src/MoveHandle.tsx` (modify), `packages/markdown/src/Markdown.tsx` (modify), `.changeset/components-ship-their-own-glyphs.md` (new)
- **Do:**
  - Replace each `<IconGlyph name="caretDown" …/>` whose name is written in the file with `<Glyph icon={caretDownGlyph} …/>`, with `import { Glyph } from '@ship-it-ui/icons/glyph';` and `import { caretDown as caretDownGlyph } from '@ship-it-ui/icons/glyphs';`. Always import under the name with `Glyph` at its end: `close`, `check` and `add` are names the components use. Keep every other prop. A name chosen between literals becomes a choice between glyphs (`copied ? checkGlyph : copyGlyph`), and the maps in `Alert`, `Banner` and `Toast` become `Record<…, IconData>`.
  - Where an app passes the name, leave the lookup: `Accordion` (`leadingIcon`), `SegmentedControl` (`option.icon`, a file you do not change), `ListingCard` and `ListingDetail` (`flag.icon`, `f.icon`), `ComparisonTable` (`icon`). In those files only the glyphs written in the file change.
  - The components draw the same HTML as before; no component test changes.
  - `icon-imports.test.ts` reads every file under `packages/ui/src` that is not a test, and requires that exactly the five files named above import a value, not only a type, from `@ship-it-ui/icons` itself. The message says why: such an import ships all 635 icons to every app that uses the component.
  - The changeset is for `ui`, `boards` and `markdown`.
- **Verify:** `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/ui --filter=@ship-it-ui/boards --filter=@ship-it-ui/markdown --concurrency=3` → passes, `icon-imports.test.ts` included; it listed 27 files before the change.
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T4 — One file per module behind an explicit client root

- **Depends on:** T1, T3
- **Covers:** FR-5, AC-5, AC-6
- **Files:** `packages/ui/tsup.config.ts` (modify), `packages/ui/scripts/build-root.mjs` (new), `packages/ui/package.json` (modify), `packages/ui/README.md` (modify), `apps/branded-fixture/fixture.test.ts` (modify), `apps/branded-fixture/theme.test.ts` (modify), `apps/branded-fixture/root.test.ts` (new), `fixtures/packed-app/checks/size.mjs` (new), `fixtures/packed-app/app/sizes/button.tsx` (new), `fixtures/packed-app/app/sizes/alert.tsx` (new), `.changeset/a-build-bundlers-can-trim.md` (new)
- **Do:**
  - Write the size check first. `size.mjs` builds each file of `sizes/` as the only entry of a Vite build with no configuration, from the app's own `vite`, adds up the gzipped size of every `.js` file written, prints it, and fails above 100 kB (1 kB = 1000 bytes). Each page renders one component from the package root with `createRoot`. Expect about 384 kB before the change, and 77 and 76 after it.
  - `tsup.config.ts` exports two configurations. **CommonJS**: today's settings for `src/index.ts` and `src/theme.ts`, `format: ['cjs']`, with the directives plugin. **ES modules**: every `.ts` and `.tsx` file under `src` except tests and `src/test`, `format: ['esm']`, `splitting: false`, `treeshake: false`, `dts` for the two public entries only, and an esbuild plugin that resolves each relative import to its source file (`.ts`, `.tsx`, or the folder's `index.ts`) and returns it as external with the path written out relative to the importing file and ending in `.js`. Node needs the full path. An import it cannot resolve is an error. esbuild keeps each file's `'use client'` itself, so this configuration has no directives plugin.
  - Neither configuration cleans, because both write to `dist`; the `build` script becomes `rm -rf dist && tsup`. If running both from one file does not work, run tsup twice from the script.
  - `scripts/build-root.mjs`, run by `onSuccess` of the ES configuration so that `tsup --watch` runs it too, replaces the built `dist/index.js`, which is a chain of `export *`. It reads `dist/index.js` and the built `index.js` files it leads to with the `typescript` parser, follows each export to the file (or package, as for `DialogTitle`) that defines it, and writes `'use client';` and one `export { name } from './path.js';` per runtime export. Delete `dist/index.js.map`. Next.js built with webpack refuses `export *` in a file with the directive, and Turbopack then trims nothing, so the names must be written out. Throw for an export that leads nowhere. `dist/theme.js` stays without the directive and without React.
  - Say in a comment in the configuration why the build has this form: a bundler drops files it does not need, and keeps a call or a property write it cannot prove harmless; and that `sideEffects` in `package.json` is what allows it. `exports`, `files` and `sideEffects` do not change.
  - `apps/branded-fixture/fixture.test.ts` collects class names from the top level of `dist` (`readdirSync(uiDist)`): read it with `{ recursive: true }`. In `theme.test.ts`, "imports react, so the check on the theme entry can see an import" reads the root: read `components/Button/Button.js` for the ES build and `index.cjs` for the other. "starts with the client directive" stays as it is.
  - `root.test.ts`, on the built package: `index.js` has no `export *`; the names of `await import('@ship-it-ui/ui')` equal those of `require('@ship-it-ui/ui')`; for each non-test file under `packages/ui/src`, its built file starts with the directive exactly when the source does, except `index.ts`, whose built file is the generated root; no built `.js` file has a relative import without `.js` at its end.
  - README: a short paragraph under "Architecture" on the shape of `dist`, that apps import from the package root only, and that using `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` or `IconGlyph` ships every icon, about 180 kB gzipped, even when no icon is passed, because they look icons up by name.
  - The changeset: an app now ships only the components it imports, except that using `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` or `IconGlyph` still ships every icon. "Behaviour change:" the files inside `dist` are arranged differently; the import paths are the same.
- **Verify:** `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/ui --filter=branded-fixture --concurrency=3` → passes; `node fixtures/packed-app/run.mjs` → `ok size` with both pages under 100 kB, and every other check `ok`; `pnpm exec turbo run test --filter='./packages/*' --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3 && node apps/docs-site/scripts/overlay-check.mjs` → every line `ok`. In your report: the `FAIL size` line from before the change.
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T5 — A stylesheet without the fonts

- **Depends on:** T4
- **Covers:** FR-6, AC-7
- **Files:** `packages/ui/src/styles/fonts.css` (new), `packages/ui/src/styles/globals.core.css` (new), `packages/ui/src/styles/globals.base.css` (modify), `packages/ui/src/styles/globals.no-fonts.css` (new), `packages/ui/src/styles/no-fonts.test.ts` (new), `packages/ui/src/utils/cn.test.ts` (modify), `packages/ui/src/utils/cn.ts` (modify), `packages/ui/package.json` (modify), `packages/ui/README.md` (modify), `apps/docs-site/app/(docs)/foundations/typography/page.mdx` (modify), `docs/customizing-tokens.md` (modify), `fixtures/packed-app/checks/fonts.mjs` (new), `.changeset/a-stylesheet-without-fonts.md` (new)
- **Do:**
  - Move the five `@fontsource-variable` imports to `fonts.css` and the rest of `globals.base.css` to `globals.core.css`, unchanged. `globals.base.css` becomes the two imports, fonts first: it is a public subpath and must give the same CSS as before. `globals.css` and `globals.workspace.css` do not change.
  - `globals.no-fonts.css` imports `globals.core.css` and has the same `@source '../../dist/**/*.js';` line as `globals.css`. Add it to `exports` beside the others. `fonts.css` and `globals.core.css` are packed by the `src/styles/*.css` entry of `files` and are not in `exports`.
  - A test compiles `globals.base.css` and `globals.core.css` with `@tailwindcss/node`, as `packages/ui/src/styles/tailwind-version.test.ts` does, for a few classes: the two results are equal once `@font-face` rules are removed, the first has 20 of those and the second none.
  - `cn.test.ts` reads the tokens from the text of `globals.base.css`: point it at `globals.core.css`, and correct its describe name, its comment and the comment in `cn.ts`, whose code does not change. Its number of tests must not fall. If another test reads the text and looks for something that moved, stop and report it.
  - `fonts.mjs` builds the packed app once with each stylesheet: 20 `woff2` files with `globals.css`, none with the other. It builds from a copy of the app's `app.css`, in which it replaces only the `globals.css` import, into an output folder of its own, and leaves the app's files as they were, because other checks run after it.
  - Docs: import `globals.no-fonts.css` in place of `globals.css` when the app loads its own fonts, name them with `typography.fontFamily` in `ship-it.config.ts`, and know that `font-mono` and the three display families have no file either, so each falls to the next family in its stack.
- **Verify:** `pnpm exec turbo run build test lint --filter=@ship-it-ui/ui --filter=branded-fixture --concurrency=3` → passes; `node fixtures/packed-app/run.mjs --only fonts,build` → `ok` for both
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T6 — A test setup without dependencies

- **Depends on:** T5
- **Covers:** FR-7, AC-8
- **Files:** `packages/ui/src/test-setup.ts` (new), `packages/ui/src/test-setup.test.ts` (new), `packages/ui/src/test-setup.node.test.ts` (new), `packages/ui/src/test/setup.ts` (modify), `packages/ui/tsup.config.ts` (modify), `packages/ui/package.json` (modify), `packages/ui/README.md` (modify), `apps/branded-fixture/root.test.ts` (modify), `.changeset/test-setup-for-jsdom.md` (new)
- **Do:**
  - `test-setup.ts` imports and exports nothing (`export {};`). It adds each of these only where it is missing: `ResizeObserver` and `IntersectionObserver` on `globalThis`; with a `window`, `matchMedia` (matches nothing, has both the old and the new listener methods) and, on `Element.prototype`, `scrollIntoView`, `scrollTo`, `hasPointerCapture` (returns `false`), `setPointerCapture` and `releasePointerCapture`. Plain functions, no `vi`. Without a `window` it must not throw.
  - It also adds one capturing `blur` listener to `window`, once even if the module is loaded twice, that calls `stopImmediatePropagation()` when the event has a `relatedTarget` and its `target` is not a node (`!('nodeType' in event.target)`). The reason, for the comment: jsdom 30.1.0 sends `blur` to `window` when focus moves after a focused element was removed, and Radix closes its menus and lists on that event. A real window blur has no `relatedTarget`. The check on the target matters: without it the listener swallows the blur of every element, and two of this package's own tests fail.
  - `packages/ui/src/test/setup.ts` imports it and drops its own copies of the same stubs; it keeps the axe matchers, the console filter and `cleanup`.
  - Tests: each stub is added when missing and an existing function is left alone (delete or replace it, then load the module again with `vi.resetModules()`); a `blur` dispatched on `window` with a `relatedTarget` does not reach a listener on `window`, one without does, and the blur of an input that loses focus to another reaches a listener on the input; in `test-setup.node.test.ts`, which starts with `// @vitest-environment node`, the module loads.
  - Add the entry to the CommonJS configuration and to the declarations, the subpath `./test-setup` to `exports`, and `./dist/test-setup.*` to `sideEffects`, since importing it is all it does. In `root.test.ts`: the built `test-setup.js` and `test-setup.cjs` import nothing and carry no directive.
  - README, "Testing an app that uses these components": `setupFiles: ['@ship-it-ui/ui/test-setup']` for vitest, `setupFiles` in jest; it does not clean up after a test or add matchers; what it adds; which jsdom version has the fault.
- **Verify:** `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/ui --filter=branded-fixture --concurrency=3` → passes, `test-setup.test.ts` included; `node -e "require('./packages/ui/dist/test-setup.cjs');console.log(typeof ResizeObserver)"` → `undefined`, since a server has none (corrected after review: the card had `function`, against the edge case above)
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T7 — Licence notices for the icons

- **Depends on:** T1, T2
- **Covers:** FR-8, AC-9
- **Files:** `packages/icons/scripts/build-notices.ts` (new), `packages/icons/scripts/build-notices.test.ts` (new), `packages/icons/licences/lucide.txt` (new), `packages/icons/licences/phosphor.txt` (new), `packages/icons/licences/simple-icons.json` (new), `packages/icons/THIRD-PARTY-NOTICES.md` (new), `packages/icons/package.json` (modify), `packages/icons/README.md` (modify), `packages/icons/src/icon-manifest.ts` (modify), `fixtures/packed-app/checks/contents.mjs` (modify), `.changeset/icon-licences.md` (new)
- **Do:**
  - `lucide.txt` and `phosphor.txt` are the `LICENSE` files of `lucide-static` 1.97.0 and `@phosphor-icons/core` 2.1.1, copied word for word (`npm pack <name>@<version>` in a temporary folder). Lucide's holds a second notice, MIT, for the icons that came from Feather: keep it.
  - `simple-icons.json` records what `data/simple-icons.json` of `simple-icons` 16.42.0 declares for the logos in `logoManifest` and the brand glyphs in `glyphManifest`, by slug: the licence where an entry has one (16 do: `dotnet` with CC0-1.0, and 15 with another, such as `git` CC-BY-3.0 and `vuedotjs` CC-BY-NC-SA-4.0), and `null` for the 21 slugs that version no longer has. Record the version in the file. One entry, `webpack`, has a custom licence with a `url`: keep the `url` where there is one, and link it in the table.
  - `build-notices.ts` writes `THIRD-PARTY-NOTICES.md` from the manifest, the `info.json` of each `@iconify-json/*` package and the files above. For each set: name, author, licence, link, and the names of the icons taken from it. Lucide (ISC) and Phosphor (MIT) with their full text. Solar, by 480 Design, CC BY 4.0, with the link to the licence and the sentence it asks for on changes: Iconify replaced the fixed colours with `currentColor`, and `Glyph` sets the size. Simple Icons, CC0 1.0 for the collection, then a table of the logos with a licence of their own, a list of those whose licence is not recorded, and a sentence that logos are trademarks of their owners and that an app checks the owner's brand rules before using one. It throws for a set in the manifest that it has no notice for.
  - Run it from the `build` and `icons:sync` scripts, after the icon data; add `THIRD-PARTY-NOTICES.md` to `files`. `license` in `package.json` stays `MIT`, which is the licence of the code.
  - Tests: the committed file equals a fresh one; a set without a notice throws; every slug in `simple-icons.json` is used in the manifest, and every one with a licence of its own appears in the notices.
  - Correct the README and the comment at the top of `icon-manifest.ts`, which name three sets: there are four. The README says that an app which ships the icons passes these notices on.
  - `contents.mjs` also requires the notices file in the icons tarball.
  - Change no icon and remove no name, whatever its licence.
- **Verify:** `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/icons --concurrency=3` → passes; `node fixtures/packed-app/run.mjs --only contents` → `ok contents`; `grep -c 'CC BY 4.0\|480 Design' packages/icons/THIRD-PARTY-NOTICES.md` → at least 1
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T8 — The guide, from an empty folder to a tested page

- **Depends on:** T5, T6, T7
- **Covers:** FR-9, AC-10
- **Files:** `apps/docs-site/app/(docs)/get-started/first-app/page.mdx` (new), `apps/docs-site/content/navigation.ts` (modify), `apps/docs-site/app/(docs)/get-started/installation/page.mdx` (modify), `apps/docs-site/app/(docs)/get-started/upgrading/page.mdx` (modify), `fixtures/packed-app/run.mjs` (modify), `fixtures/packed-app/checks/guide.mjs` (new), `fixtures/packed-app/checks/tests.mjs` (new), `fixtures/packed-app/app/package.json` (modify), `fixtures/packed-app/app/pnpm-lock.yaml` (modify), `fixtures/packed-app/app/vite.config.ts` (modify), `fixtures/packed-app/app/ship-it.config.ts` (new), `fixtures/packed-app/app/.gitignore` (new), `fixtures/packed-app/app/src/main.tsx` (modify), `fixtures/packed-app/app/src/app.css` (modify), `fixtures/packed-app/app/src/App.tsx` (new), `fixtures/packed-app/app/src/App.test.tsx` (new), `fixtures/packed-app/app/src/link.tsx` (new), `fixtures/packed-app/app/src/theme.config.ts` (new), `.github/workflows/packed-install.yml` (modify)
- **Do:**
  - Grow the packed app into the guide's app, no further than the guide needs: a brand colour in `ship-it.config.ts`, compiled by `shipit build-tokens` into `.ship-it/tokens.css` before each build and imported in `src/app.css` with `@import '../.ship-it/tokens.css';` after the global stylesheet, not from `main.tsx`, because Tailwind reads the line heights of type steps only there; two pages with `react-router` 8.5.5 and a `LinkProvider` whose adapter passes `href` as `to`, as on the routing page; the theme script in `index.html` and the controller started in `main.tsx`, as the section "A single-page app (Vite)" of the theme modes page sets them up, with a `ThemeModeControl`; and one test with vitest, jsdom 31.3.0 and Testing Library, that uses `@ship-it-ui/ui/test-setup`, opens a `Select`, chooses an option and follows a link. Exact versions; add nothing else.
  - `tests.mjs` runs the app's tests. `run.mjs` runs the token command after the install, so that `types` and `build` find its output.
  - The guide, "Your first app", is a page in the Overview group after Installation: create the folder, install (the packages, `tailwindcss` and `@tailwindcss/vite`), the stylesheet, the first page, the brand, the router, the theme, the test, and where to read more on each. Each code block that is a file of the app starts with a comment with its path, `// src/link.tsx`, and holds the whole file. React Router is named, since the code must run; say that the routing page has the adapter for others.
  - `guide.mjs` reads the page, takes every code block whose first line is such a comment (`//`, `/* */` or `<!-- -->`), and requires the rest of the block to equal that file of the app, after trimming the ends. It fails when it finds fewer than six blocks. Add the page to the `paths` of the workflow.
  - Installation page: `tailwindcss` in the install commands; a link to the guide; one sentence each on the stylesheet without fonts, on the test setup, and on size: an app ships the components it imports, and using `Accordion`, `SegmentedControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` or `IconGlyph` ships every icon, about 180 kB gzipped, even when no icon is passed. Its example that imports the token file from a script imports it from the stylesheet instead.
  - Upgrading page, a section "A fix in a dependency": the packages accept newer patch and minor releases of what they depend on, so when an advisory has a fix inside that range an app takes it by updating its lock file, without waiting for a release here; outside the range, use the package manager's `overrides` until the next release and report it; the diagram frame of `@ship-it-ui/markdown` is a finished bundle with its own copies, so a fix there needs a release. Promise no number of days. Under "How to upgrade", give step 1 one command for pnpm and one for npm that take the latest of every `@ship-it-ui/*` package at once.
  - The docs site is not published to npm, so there is no changeset.
- **Verify:** `node fixtures/packed-app/run.mjs` → `ok` for `build`, `contents`, `declared`, `fonts`, `guide`, `size`, `tests` and `types`; `pnpm exec turbo run build --filter=docs-site --concurrency=3 && test -f apps/docs-site/out/get-started/first-app/index.html` → exit code 0. In your report: the `FAIL guide` line with one character changed in `src/link.tsx`.
- **Kind:** docs · **Size:** M · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: The packed app, its workflow and the tailwindcss peer"]
  T2["T2: One export per glyph and per logo"]
  T3["T3: The components import the glyphs they draw"]
  T4["T4: One file per module behind an explicit client root"]
  T5["T5: A stylesheet without the fonts"]
  T6["T6: A test setup without dependencies"]
  T7["T7: Licence notices for the icons"]
  T8["T8: The guide, from an empty folder to a tested page"]
  T2 --> T3
  T1 --> T4
  T3 --> T4
  T4 --> T5
  T5 --> T6
  T1 --> T7
  T2 --> T7
  T5 --> T8
  T6 --> T8
  T7 --> T8
```

- Wave 1: T1, T2 (can run in parallel)
- Wave 2: T3, T7 (can run in parallel)
- Wave 3: T4
- Wave 4: T5
- Wave 5: T6
- Wave 6: T8
- Critical path: T2 → T3 → T4 → T5 → T6 → T8

## Open questions

None open. The maintainer settled these on 2026-12-30:

- The `vue` logo, which Simple Icons lists as CC BY-NC-SA 4.0, and the share-alike `jenkins`, `php`, `ruby` and `rust` stay, with their licences stated. The maintainer was told that this is a legal risk and accepted it. It is settled before 1.0, together with the question on the vehicle logos.
- "Packed install" is not a required check on `main`.
- This plan is built after the four others, because T3 and T5 change files that they change too.

## Audit

An independent reader read this on 2026-12-30, packed all 11 packages and made the split of T5: A-1 holds (one configuration file writes both builds), the release path cannot be reached from the new job, and nothing in the four other plans breaks a card. Two cards could not be finished as written: four packages have no README (T1), and `cn.test.ts` reads the text of `globals.base.css` (T5). Five components ship every icon even when none is passed, which this plan had described too kindly; it says so now. The smaller points are in T1 and T4 to T8. Not covered: the Next.js sizes, the blur filter, the code of the guide, the time on a CI runner.

## Status

Approved by the maintainer on 2026-12-30, together with the four other plans that were left, to be built on `consumer-requests-2026-12` and pushed there as each part passes. No pull request and no release. An independent reader checks the plan before its build starts.

On approval: amend [ssr-rsc-support-strategy](../decisions/ssr-rsc-support-strategy.md), which rejects split entries because they multiply files, with the measurements under Approach; and correct [toast-function-is-for-client-code](../decisions/toast-function-is-for-client-code.md), whose rule holds while its reason (one bundle that starts with the directive) becomes a root that does.

**Built on 2026-12-30**, all eight tasks, pushed to the branch. Both notes named above are amended.

| Task                                  | Commit                 |
| ------------------------------------- | ---------------------- |
| T1 The packed app and its workflow    | `5731253e`             |
| T2 One export per icon                | `267637da`             |
| T3 Components import their own glyphs | `597270f5`             |
| T4 One file per module, a client root | `55e11607`             |
| T5 A stylesheet without fonts         | `ed6db399`             |
| T6 `test-setup`                       | `f57d570f`             |
| T7 Icon licence notices               | `d6e091a7`             |
| T8 The guide and the upgrading page   | `e5fee391`, `73e2889c` |

Checks at `d31157ec`: build, tests, types and lint of every package pass uncached (53 tasks; `ui` 3,750 tests); the packed app prints `ok` for all eight checks, a page with one `Button` at 77.1 kB and one with an `Alert` at 76.3; `picker-check`, `overlay-check`, `layout-check`, `tap-check` and `mermaid-frame-check` pass in Chrome; nothing above a patch; no advisory for the frame. SC-3 and SC-4 at `55e11607`, in a Next.js 16.5.3 app from the tarballs: a server page with one `Button` is 146.6 kB with Turbopack and 144.2 with webpack (136.7 and 134.3 with a plain button), and a server page that calls `cn()` fails in both as before.

Two independent readers reviewed it, and found nothing that blocks. Fixed after them: `gl-matrix` was missing from the packages of the diagram frame, and the frame's build now compares what each package's published source imports with its record (`2016c662`, `ca244e09`); Nuxt's logo was listed as unknown to Simple Icons (`64b0dc53`); `Tree` needed `CSS.escape`, which jest's DOM lacks (`8b89d19d`); `test-setup` gave server tests two browser classes (`3e47e90f`); the guide check could lose a file without failing (`6ce60c48`). The five commits from `8b89d19d` to `d31157ec` were tested and not read by another.

Known limits: `Accordion`, `SegmentedControl`, `ThemeModeControl`, `ListingCard`, `ListingDetail`, `ComparisonTable` and `IconGlyph` still ship every icon; a new package of the frame that publishes no source and merged a development dependency is not noticed.

Still to be shown: `packed-install.yml` and `audit.yml` on GitHub, which the pull request does for the first.

## Related

- [consumer-requests-of-december-2026-what-was-declined-or-chan](../decisions/consumer-requests-of-december-2026-what-was-declined-or-chan.md): what was declined, and why the icon root keeps everything
- [ci-strict-resolution-masks](../scars/ci-strict-resolution-masks.md): the fault the `declared` check looks for
- [a-release-fails-on-steps-pull-request-ci-never-runs](../scars/a-release-fails-on-steps-pull-request-ci-never-runs.md): why nothing here touches the release
- [changelogs-in-packages-and-the-stability-promise](changelogs-in-packages-and-the-stability-promise.md): wrote the upgrade page T8 extends

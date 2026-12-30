---
type: plan
status: completed
approval: approved
created: 2026-12-30
updated: 2026-12-30
summary: The theme tool's --check also measures status text on the tints that badges, banners and listings draw, and fails on it only with a flag; the light status text gets darker so that it passes; a config can set a line height for each type step; the guide lists the spacing and letter-spacing names that differ from Tailwind's.
author: claude-opus-5-6
tags: [tokens, contrast, accessibility, typography, documentation]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@61df708
---

# Plan: Contrast on tints, line heights, and token documentation

## Summary

`shipit build-tokens --check` says a theme has no failing pair while green text on a listing's green tint reads at 3.57:1. This plan measures those tints and reports them without failing, darkens the three light status text colours so that the design system passes its own check, lets a config give each type step a line height, and documents where our spacing and letter-spacing names differ from Tailwind's. The one change every application sees is the darker text. Everything was prototyped, and the line heights and tints were measured in Chrome (F-4, F-6). Done when the tests named in the acceptance criteria pass, each having failed first.

## Context

- **Problem:** the check measures status text on the plain surfaces only. The design system's own light theme fails on 14 of the 66 tint pairs. A config can set a size for `body` but not its line height, so a brand adds a `leading-*` class beside every size. `p-5` is 22px here and 20px in Tailwind, and nothing in the customising guide says so.
- **Why now:** a branded consumer is moving onto the package and found each of these while converting pages.
- **Request:** the maintainer asked for the remaining plans of the programme to be written and shown together before anything is built.

## Success criteria

- SC-1: `--check` reports the contrast of status text on every tint that a component draws. (stated)
- SC-2: a build that passes `--check` today still passes, unless a flag asks for the tints too. (stated)
- SC-3: the design system's own light and dark themes pass on every tint. (stated)
- SC-4: a config can set the line height of a type step, and nothing changes when it does not. (stated)
- SC-5: the customising guide states each spacing step and letter-spacing name that differs from Tailwind's, with both values. (stated)

## Non-goals

- Changing a spacing or letter-spacing value, or renaming a step.
- Default line heights for the type steps. That would move text in every application.
- Line heights for the mobile steps (`text-m-*`) or for text sized by a density token. Nobody has asked.
- `purple` and `pink` words on a listing's tint. They fail too (F-3) but are no status, have no text role, and their colour also fills dots and charts. Left for a later change, by the maintainer's decision.
- `<Badge color="…">` and other colours given in code: a config check cannot see them.
- Changing the fills `ok`, `warn` and `err`, the tints, or any dark colour.

## Constraints

- The line `contrast: 108 pairs, …` and the exit code of `--check` stay as they are for a config that passes today.
- No export, prop or config key is renamed or removed ([prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md)).
- Every changeset is a `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)) and names a change in behaviour in a sentence starting "Behaviour change:".
- `packages/tokens/styles/tokens.css` is generated and ignored by git.
- The repository is public: tracked files say "a branded consumer" and carry no request numbers.
- No commit signature; stage by path; no `git stash`.

## Facts and assumptions

The commands ran on 2026-12-30 in a copy of `61df708`.

### Facts

- F-1: the check measures text on three surfaces, two accent plates and six fills, and no status tint — evidence: `packages/tokens/src/check.ts:38`.
- F-2: status words are drawn on tints of 15% (`Badge`), 18% (`Banner`) and 25% (`ListingCard`, `ListingDetail`) of their fill — evidence: `packages/ui/src/components/Badge/Badge.tsx:25`, `packages/ui/src/patterns/Banner/Banner.tsx:23`, `packages/ui/src/patterns/ListingCard/ListingCard.tsx:241`, `packages/ui/src/patterns/ListingDetail/ListingDetail.tsx:80`. The entity badges use 15% — evidence: `packages/shipit/src/entity/types.ts:93`. `EmptyState` colours only a hidden icon.
- F-3: ran: the checker's own colour functions on every tint → the tables under Approach. `purple` words on the 25% tint reach 4.26, 4.39 and 4.07 on `bg`, `panel` and `panel-2`, `pink` 4.25, 4.38 and 4.06.
- F-4: ran: a prototype of T1 and T2 → before the new colours 66 pairs, 14 below 4.5:1, all light; after them none, at each accent hue from 0 to 355 in steps of 5, the lowest 4.556. In Chrome 159 the drawn pixels gave 4.55 for the lowest, and every pair was at least 4.5.
- F-5: ran: the prototype on the invented brand of `apps/branded-fixture` → 2 of 66 tints below 4.5:1 (light `okText` 4.20 and `warnText` 4.16 on 25% over `panel-2`), and its test, which needs exit code 0, still passes.
- F-6: ran: `@tailwindcss/node` on `globals.base.css` → `.text-body` has a font size and no line height. With `@theme inline { --text-body--line-height: var(--line-height-body); }` after it → `.text-body` and `.md\:text-body` have `line-height: var(--tw-leading, var(--line-height-body))`, `.text-h1` has none, `leading-tight` still sets `--tw-leading`, and no `@theme` is left in the output.
- F-7: a type step sets no line height today, and a test says so — evidence: `packages/ui/src/styles/type-scale.test.ts:42`. The emitter writes any key under `lineHeight` already — evidence: `packages/tokens/src/emit-sparse.ts:273`.
- F-8: ran: the compiled classes → `p-5`, `p-6` and `p-8` read the tokens of 22, 28 and 40px; `p-7`, `p-9` and up are Tailwind's multiples of 4px. The tokens are in `packages/tokens/src/spacing.ts`, the bridge at `packages/ui/src/styles/globals.base.css:145`.
- F-9: ran: the same for `tracking-*` → ours are `xtight` -0.9px, `tight` -0.3px, `normal` 0, `wide` 1.4px, `xwide` 1.8px; Tailwind's `tighter` -0.05em, `wider` 0.05em and `widest` 0.1em stay. `leading-tight` and `leading-snug` are Tailwind's 1.25 and 1.375: the config's `lineHeight.tight` (1.08) and its three neighbours are CSS variables that no class reads.
- F-10: ran: the suites with the prototype → `tokens` 323 pass after its snapshot was updated; `branded-fixture`, `shipit`, `markdown`, `boards` and `next` pass; in `ui`, only the 15 assertions of F-7 fail.

### Assumptions

- A-1: an application that sets a step's line height imports the override file from the stylesheet that imports `globals.css`, or can. If wrong, its line heights have no effect, and nothing else changes. Settled by T4, which says so.
- A-2: nobody depends on the exact light status text colours. If wrong, a screenshot test of theirs differs. Settled by the maintainer, who judges the tables below.

## Approach

### The darker text, for the maintainer to judge

Only the lightness changes; hue and chroma stay. Each value is the lightest, in steps of 0.01, that reaches 4.5:1 everywhere the colour is drawn. Dark theme colours do not change: their lowest pair is 4.96.

| Role       | Now                            | Proposed                        |
| ---------- | ------------------------------ | ------------------------------- |
| `okText`   | `oklch(0.5 0.17 150)`, #007c25 | `oklch(0.44 0.17 150)`, #006a0f |
| `warnText` | `oklch(0.5 0.17 75)`, #994e00  | `oklch(0.47 0.17 75)`, #8f4500  |
| `errText`  | `oklch(0.5 0.19 25)`, #b71824  | `oklch(0.49 0.19 25)`, #b31220  |

Contrast in the light theme, now → proposed. Below 4.5 fails, in bold.

| Text on           | Drawn by                       | `bg`            | `panel`         | `panel-2`       |
| ----------------- | ------------------------------ | --------------- | --------------- | --------------- |
| `okText`, plain   | words on a surface             | 5.21 → 6.64     | 5.39 → 6.88     | 4.94 → 6.30     |
| `okText`, 15%     | `Badge`, entity badges         | **4.28** → 5.46 | **4.42** → 5.64 | **4.08** → 5.20 |
| `okText`, 18%     | `Banner`                       | **4.11** → 5.24 | **4.24** → 5.41 | **3.92** → 5.00 |
| `okText`, 25%     | `ListingCard`, `ListingDetail` | **3.73** → 4.76 | **3.85** → 4.91 | **3.57** → 4.56 |
| `warnText`, plain | words on a surface             | 5.92 → 6.74     | 6.13 → 6.98     | 5.62 → 6.39     |
| `warnText`, 15%   | `Badge`, entity badges         | 4.85 → 5.52     | 5.01 → 5.70     | 4.63 → 5.26     |
| `warnText`, 18%   | `Banner`                       | 4.66 → 5.30     | 4.81 → 5.47     | **4.44** → 5.06 |
| `warnText`, 25%   | `ListingCard`, `ListingDetail` | **4.22** → 4.80 | **4.35** → 4.95 | **4.04** → 4.59 |
| `errText`, plain  | words on a surface, menus      | 6.40 → 6.69     | 6.63 → 6.92     | 6.07 → 6.34     |
| `errText`, 15%    | `Badge`, entity badges         | 4.95 → 5.16     | 5.11 → 5.34     | 4.71 → 4.92     |
| `errText`, 18%    | `Banner`                       | 4.69 → 4.89     | 4.84 → 5.05     | **4.46** → 4.66 |

`infoText` and `accentText` pass on every tint (lowest 6.06) and stay. A badge in a selected table row, which lies on a further accent tint, also passes: the lowest is `errText`, 4.51, at any accent hue.

- **Lighter tints instead:** rejected as the only change. `okText` fails on 15% too, so the text must change anyway. With the listings at 18% it could be `oklch(0.46 0.17 150)`, two steps lighter than proposed; that changes two components as well as the text, for a difference few would see.

### The check

**Chosen:** a second list of pairs beside the first, with its own summary line and a flag `--strict-tints` that makes it count. The deciding factor is SC-2: adding the pairs to the 108 would fail builds that pass today.

A brand's list of tints is ours, not its own: the check knows what our components draw. A test in `ui` compares the list with the component sources, so that a new tint cannot be forgotten.

### The line heights

**Chosen:** the config takes the step names under `typography.lineHeight`, and the generated override file gets a `@theme inline` block with one line for each step that is set. Tailwind then gives that step's class a line height, with its variants, and leaves every other step as it is. The deciding factor is SC-4: the package's stylesheet does not change, so an application that sets nothing gets the same CSS as today.

- **A `revert-layer` fallback in the package's stylesheet:** rejected. It would work wherever the override file is imported, but it drops the line height of another class under it, such as `text-sm` in `text-sm md:text-body`, in applications that set nothing.
- **A plain `var()` without a fallback:** rejected. The declaration would compute to `inherit` and override a rule in a lower layer.
- **Plain rules in the generated file:** rejected. They would miss variants such as `md:text-body`, and would beat `leading-*`.

### Visible changes

- V-1: in the light theme, words in `okText`, `warnText` and `errText` are darker, by the tables above. An application that sets these roles sees no change.
- V-2: `--check` prints one more summary line and a line for each tint below 4.5:1. Its exit code does not change.

## Risks and rollback

- R-1: an application that imports the override file from a script sets a line height and sees nothing. The file's own comment and the guide say where to import it.
- R-2: the list of tints goes out of date. The test in T2 fails and names the file to edit.
- R-3: a script reads the last line of `--check`. The `contrast:` line stays last.
- **Rollback:** one commit per task. T1 cannot be reverted alone while T2 stands, because T2's tests use it.
- **Migration:** N/A — no stored data. An application regenerates its override file only when it sets a line height.

## Specification

### Requirements

- FR-1: the check measures and reports status and accent text on the tints of F-2, in both themes. (SC-1)
- FR-2: `--strict-tints` makes a failing tint fail the check. (SC-1, SC-2)
- FR-3: the light `okText`, `warnText` and `errText` have the proposed values. (SC-3)
- FR-4: `typography.lineHeight` takes the type steps, and the generated override file makes the `text-*` class of each step that is set use it. (SC-4)
- FR-5: the customising guide and the docs site describe the check, the line heights, and the names that differ from Tailwind's. (SC-5)

### Acceptance criteria

- AC-1 (FR-1): a config with the present light status colours gives 66 tint pairs, of which 14 fail; `okText on 15% ok over bg` is 4.28.
- AC-2 (FR-2): for that config `--check` exits 0 and prints the 14 pairs, `tints: 66 pairs, 14 below 4.5:1, 0 unverified`, and then the `contrast:` line as before; with `--strict-tints` it exits 1. `--strict-tints` without `--check` is an error.
- AC-3 (FR-3): a test in `check.test.ts` finds no failing tint in the default themes at any accent hue from 0 to 355 in steps of 5.
- AC-4 (FR-1): the tints with status text in the sources of `ui` are exactly those in the list.
- AC-5 (FR-4): `lineHeight: { body: 1.6, bodySm: 1.5 }` type-checks and is written as `--line-height-body: 1.6;` and `--line-height-body-sm: 1.5;`; a name that is neither a step nor a present key is a type error.
- AC-6 (FR-4): `globals.base.css` followed by the generated file for `lineHeight: { body: 1.6 }`, compiled, gives `text-body` and `md:text-body` the line height `var(--tw-leading, var(--line-height-body))` and `text-h1` none; the file generated without a step's line height holds no `@theme`.
- AC-7 (FR-5): `grep -c "Names shared with Tailwind" docs/customizing-tokens.md` prints 1, and the section holds both tables of T4.

### Non-functional targets

N/A — no performance, size or load target applies.

### Interfaces and data shapes

```ts
// packages/tokens/src/check.ts, not exported from the package
export const checkTints: (config: ShipItConfig, options?: CheckOptions) => PairResult[];
// packages/tokens/src/config.ts
lineHeight?: Partial<Record<LineHeightToken | FontSizeToken, number>>;
```

### Edge cases

- **A fill that cannot be read, such as `lab()`:** its tints are unverified; with `--strict-tints` that fails, unless `--allow-unverified` is given (T1).
- **A translucent surface:** unverified, as in the first list (T1).
- **`--strict-tints` with an older CLI:** an unknown argument is an error, so it cannot pass silently.
- **`text-body leading-tight`:** `leading-tight` wins (F-6). In `cn('leading-tight text-body')` the size comes last and removes it, as today. T4 documents it.

## Verification

- **Setup:** `pnpm install --frozen-lockfile`.
- **Commands:** `pnpm exec turbo run build test typecheck lint --concurrency=3`, defined in `package.json` and `turbo.json`.
- **Baseline at `61df708`:** `ui` 3,473 tests and `tokens` 323 pass; every package passed uncached on `7692eaa`, the last change to code.
- **Final check:** `pnpm exec turbo run build test typecheck lint --force --concurrency=3` → passes; `pnpm exec changeset status` → nothing above `patch`. SC-1 by AC-1 and AC-4, SC-2 by AC-2 and the unchanged fixture test, SC-3 by AC-3, SC-4 by AC-5 and AC-6, SC-5 by AC-7.
- **By a person, before the release:** the docs site in Safari and Firefox: the light badges, banners and listing cards, for the new colours.

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root, one heavy command at a time.
- Tests need built dependencies: `pnpm exec turbo run build --filter=@ship-it-ui/ui^...` builds them. After a change to `packages/tokens`, build it before you test `ui`. One file: `pnpm --filter <package> exec vitest run <path inside the package>`.
- Tests use vitest with explicit imports. Write the new tests first, run them on the unchanged code and say in your report which failed.
- An example is `apps/docs-site/examples/<component>/<name>.tsx`; after `pnpm exec turbo run build --filter=docs-site`, `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0.
- A changeset is a new file `.changeset/<name>.md`: `---`, one line `'<package>': patch` per package, `---`, a blank line, then plain sentences for someone using the package. Start a change in existing behaviour with "Behaviour change:".
- The repository is public: name no consumer or outside product, and no request number. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- No new dependency. Format what you touch: `pnpm exec prettier --write <files>`. `packages/tokens/styles/tokens.css` is generated; do not commit it.
- If a test outside your card's Files fails because of your change, stop and report it. Do not edit `docs/agent/`, `.private/` or files outside your card. Stage by path; never `git add -A` or `git add .`; never `git stash`.

### T1 — Measure text on tints

- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1, AC-2
- **Files:** `packages/tokens/src/check.ts` (modify), `packages/tokens/src/check.test.ts` (modify), `packages/tokens/src/cli.ts` (modify), `packages/tokens/src/cli.test.ts` (modify), `.changeset/check-status-text-on-tints.md` (new)
- **Do:**
  - In `check.ts` add a list of `[text role, fill, percent]` with a comment that a test in `packages/ui/src/styles/status-text.test.ts` compares it with the components: 15% for `okText`/`ok`, `warnText`/`warn`, `errText`/`err`, `infoText`/`info`; 18% for the same four and `accentText`/`accent`; 25% for `okText`/`ok` and `warnText`/`warn`.
  - Export `checkTints(config, options)` beside `checkConfig`. For each theme, surface and entry: lay the fill, with its alpha times the percentage, over the surface with `composite`, and measure the text on the result. `color-mix(in oklab, X, transparent N%)` only lowers the alpha of X, so this is what a browser draws. A pair is named `okText on 15% ok over bg`. Share the reading and measuring code with `measureTheme`; do not copy it. The result of `checkConfig` does not change: 108 pairs, same names, same order.
  - In `cli.ts`: `--strict-tints` in `parseArgs`, `USAGE` and the comment at the top, as `strictTints`, default false; without `--check` it is the error `--strict-tints needs --check.` `runBuildTokens` takes `strictTints` and returns `tints` beside `check`. A failing tint, or an unverified one without `allowUnverified`, makes the code 1 only with `strictTints`.
  - `checkReport` prints, before the lines of the first list, `~ light: okText on 15% ok over bg 4.28:1 (below 4.5:1)` for each failing tint, a `?` line for an unverified one, and `tints: 66 pairs, 14 below 4.5:1, 0 unverified`. The `contrast:` line keeps its form and stays last. A result without `tints` prints as today.
  - Tests give a config with the three present light text colours written out (`oklch(0.5 0.17 150)`, `oklch(0.5 0.17 75)`, `oklch(0.5 0.19 25)`), so that they stay true when T2 changes the defaults. Assert AC-1, AC-2, an unreadable fill with and without `allowUnverified`, and that `checkConfig` gives 108 pairs, none failing, for that config. The existing `parseArgs` tests compare whole objects: add the new field there.
  - Changeset for `@ship-it-ui/tokens`: `--check` now also reports text on the tints that badges, banners and listing cards draw, without changing its exit code; `--strict-tints` makes it count.
- **Verify:** `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/tokens --concurrency=3` → passes, and the new tests failed before the change; `pnpm exec turbo run test --filter=branded-fixture --concurrency=3` → passes unchanged
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T2 — Darker light status text

- **Depends on:** T1
- **Covers:** FR-3, AC-3, AC-4
- **Files:** `packages/tokens/src/color.ts` (modify), `packages/tokens/src/check.test.ts` (modify), `packages/tokens/scripts/__snapshots__/build-css.test.ts.snap` (modify), `packages/ui/src/styles/status-text.test.ts` (modify), `.changeset/darker-light-status-text.md` (new)
- **Do:**
  - In the light theme of `color.ts`: `okText` `oklch(0.44 0.17 150)`, `warnText` `oklch(0.47 0.17 75)`, `errText` `oklch(0.49 0.19 25)`. Say in the comment beside them that they are the lightest that reach 4.5:1 on the 25% tint (`ok`, `warn`) and the 18% tint (`err`) of their fill. Change no other colour.
  - Test first, in `check.test.ts`: `checkTints({}, { hue })` has 66 pairs and none failing, at each hue from 0 to 355 in steps of 5.
  - Update the snapshot with `pnpm --filter @ship-it-ui/tokens exec vitest run -u`; its diff holds these three lines and nothing else.
  - In `status-text.test.ts`: find in the sources each class string that has both `bg-[color-mix(in_oklab,var(--color-<fill>),transparent_<n>%)]` and `text-<fill>-text`, and compare the sorted, unique pairs of fill and `100 - n` with a list written in the test: the 11 of T1. When they differ, the message says to change `packages/tokens/src/check.ts` as well. Check that the test fails when one `transparent_85%` in `Badge.tsx` is made `transparent_70%`, and undo that.
  - Changeset for `@ship-it-ui/tokens`. "Behaviour change: in the light theme `okText`, `warnText` and `errText` are darker, so that words in them reach 4.5:1 on the tints of badges, banners and listing cards." Give the three old and new values, and say that a config that sets these roles is not affected.
- **Verify:** `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/tokens --filter=@ship-it-ui/ui --concurrency=3` → passes, and the hue test failed before the change; `node packages/tokens/dist/cli.js build-tokens --check --strict-tints --cwd packages/tokens` → exits 0 and prints `tints: 66 pairs, 0 below 4.5:1, 0 unverified`; `git diff --stat packages/tokens/scripts/__snapshots__/build-css.test.ts.snap` → 3 insertions and 3 deletions, before you commit
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T3 — A line height for each type step

- **Depends on:** none
- **Covers:** FR-4, AC-5, AC-6
- **Files:** `packages/tokens/src/config.ts` (modify), `packages/tokens/src/config.test.ts` (modify), `packages/tokens/src/emit-sparse.ts` (modify), `packages/tokens/src/emit-sparse.test.ts` (modify), `packages/ui/src/styles/type-scale.test.ts` (modify), `.changeset/type-step-line-heights.md` (new)
- **Do:**
  - In `config.ts` let `typography.lineHeight` take the names of `fontSize` beside its own: `Partial<Record<LineHeightToken | FontSizeToken, number>>`, with a comment: a step's own line height is used by its `text-*` class, and unset it changes nothing. The two sets of names do not overlap. The mobile steps are not included.
  - `buildSparseOverride` in `emit-sparse.ts` writes `bodySm` as `--line-height-body-sm` on `:root` already. Add a last block, only when at least one step is set: `@theme inline {`, one line `--text-body-sm--line-height: var(--line-height-body-sm);` for each step that is set, `}`. A key of `lineHeight` that is not a type step (`tight`, `snug`, `normal`, `relaxed`) gets no such line. Put a CSS comment above the block: Tailwind reads it only when this file is imported from the stylesheet that imports `globals.css`. Update the function's own comment, which lists its blocks. A mode that scopes the output, if `cli.ts` or `theme-scope.test.ts` has one, must not wrap this block in a selector: `@theme` is valid only at the top level.
  - Do not change `packages/ui/src/styles/globals.base.css`, and declare no `--line-height-<step>` by default.
  - `type-scale.test.ts` asserts that a step sets no line height: keep that. Add AC-6 to it: compile `globals.base.css` followed by the text of the `:root` and `@theme inline` blocks for `body`, written out in the test, for `text-body`, `md:text-body`, `text-h1` and `leading-tight`.
  - Tests for AC-5 in `config.test.ts` (with `@ts-expect-error` for an unknown name) and `emit-sparse.test.ts`, which also holds that a config without a step's line height gives the same output as before.
  - Changeset for `@ship-it-ui/tokens`: the example `lineHeight: { body: 1.6, h2: 1.2 }`; nothing changes until a step is set; the generated file must then be imported from the stylesheet that imports `globals.css`, not from a script; when a step is set, components that use its class take it too, so rows and controls without a fixed height can grow.
- **Verify:** `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/tokens --filter=@ship-it-ui/ui --filter=branded-fixture --concurrency=3` → passes, and the new tests failed before the change; `git diff --quiet HEAD -- packages/ui/src/styles/globals.base.css` → exit code 0, since the stylesheet does not change
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T4 — Document the check, the line heights and the names that differ

- **Depends on:** T1, T2, T3
- **Covers:** FR-5, AC-7
- **Files:** `docs/customizing-tokens.md` (modify), `apps/docs-site/app/(docs)/get-started/theming/page.mdx` (modify), `apps/docs-site/app/(docs)/foundations/spacing/page.mdx` (modify), `apps/docs-site/app/(docs)/foundations/typography/page.mdx` (modify)
- **Do:**
  - In `docs/customizing-tokens.md`, under "What can be overridden": `lineHeight.*` takes the type steps, with the example `fontSize: { body: '15px' }, lineHeight: { body: 1.6 }`; unset changes nothing; import the generated file from the stylesheet that imports `globals.css` (`@import './.ship-it/tokens.css';` after it), because Tailwind reads the line heights from there, and an import from a script sets every other override but not these; `leading-*` on the element wins, and in `cn(...)` it must come after the size; `lineHeight.tight`, `.snug`, `.normal` and `.relaxed` are variables (`var(--line-height-tight)`) that no `leading-*` class reads; the mobile steps and text sized by a density token are not covered.
  - Under "Checking contrast": the tints that are measured (15% badges, 18% banners, 25% listing cards), the `~` lines and the `tints:` summary, that they do not change the exit code, and `--strict-tints`.
  - A new section "Names shared with Tailwind", with two tables. Spacing, for every class that takes a step (`p-`, `m-`, `gap-`, `h-`, `w-`, `leading-`): `5` is 22px, Tailwind's is 20px; `6` is 28px, not 24px; `8` is 40px, not 32px. `1` to `4` are the same, and every other step is Tailwind's multiple of 4px. So `7` (28px) equals `6`, and `9` (36px) is smaller than `8`. For Tailwind's value write it out: `p-[20px]`. Spacing is not part of the config. Letter-spacing: `tracking-tight` is -0.3px, Tailwind's is -0.025em; `tracking-wide` is 1.4px, not 0.025em; `tracking-normal` is 0 in both; `tracking-xtight` (-0.9px) and `tracking-xwide` (1.8px) are ours only; `tighter`, `wider` and `widest` are Tailwind's (-0.05em, 0.05em, 0.1em). Ours are lengths in px, so they do not grow with the text; `tracking.*` in the config changes them. The values are in `packages/tokens/src/spacing.ts` and `packages/tokens/src/typography.ts`: read them there, do not copy from this card if they differ.
  - Both pages have a paragraph that lists what needs the release after 0.0.10 (`docs/customizing-tokens.md`, and the theming page): add `--strict-tints` and the step names under `typography.lineHeight`.
  - On the docs site: the spacing table on the spacing page, the letter-spacing comparison and a line on `lineHeight` on the typography page, and the tints and the flag on the theming page. The spacing page says that a step `7` was skipped on purpose: add that `p-7` still exists, as Tailwind's 28px.
  - No changeset: no package changes.
- **Verify:** `grep -c "Names shared with Tailwind" docs/customizing-tokens.md` → 1; `grep -c -- "--strict-tints" docs/customizing-tokens.md` → at least 1; `pnpm exec prettier --check docs/customizing-tokens.md 'apps/docs-site/app/**/page.mdx'` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3` → passes and no page holds "Unknown example"
- **Kind:** docs · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: Measure text on tints"]
  T2["T2: Darker light status text"]
  T3["T3: A line height for each type step"]
  T4["T4: Document the check, the line heights and the names that differ"]
  T1 --> T2
  T1 --> T4
  T2 --> T4
  T3 --> T4
```

- Wave 1: T1, T3 (can run in parallel)
- Wave 2: T2
- Wave 3: T4
- Critical path: T1 → T2 → T4

## Open questions

None open. The maintainer settled these on 2026-12-30:

- The three darker colours are as proposed.
- `purple` and `pink` words on a listing's tint stay at 4.06 to 4.39 in the light theme. A text role for each is the cleaner answer and is left for a later change.

## Audit

**The code, 2026-12-30.** An independent reviewer read all four commits. The listing flag over a photo was the main finding (`okText` at 1.3 to 4.9:1, depending on the photo), fixed in `136d9f1`. The guard that should keep the measured tints and the drawn ones the same compared the components with its own copy only; `626c549` pins the measured list too, and the tints of the entity badges in `shipit`. The purple and pink flags still use their base colours, as the maintainer decided for now.

**The plan.**

The planner prototyped T1 and T2 (F-4, F-10), without the command-line flag and its report lines. An independent reader found, on 2026-12-30, that the first design of T3 (a `revert-layer` fallback in the stylesheet) changed `text-sm md:text-body` and five similar mixes in applications that set nothing: 18.57px became 26px. The coordinator replaced it with the design now under Approach and compiled it (F-6). The reader's four smaller points are in T2 and T4.

## Status

Approved by the maintainer on 2026-12-30, together with the four other plans that were left, to be built on `consumer-requests-2026-12` and pushed there as each part passes. No pull request and no release.

**Built on 2026-12-30**, all four tasks, pushed to the branch.

Still to be shown: an application that imports the generated override file through its own bundler. Only the file itself was compiled, with Tailwind.

| Task                        | Commit               |
| --------------------------- | -------------------- |
| T1 text on tints            | `b06e14a`            |
| T2 darker light status text | `53d1890`            |
| T3 line heights             | `562ae47`            |
| T4 documentation            | `22b7444`            |
| Fixes after the review      | `626c549`, `136d9f1` |

Checks: build, tests, types and lint of `tokens` (341 tests), `ui`, `shipit` and the branded fixture, and the docs build pass; `--strict-tints` reports 66 pairs, none below 4.5:1; the contrast check 108 pairs, none failing; `globals.base.css` is unchanged.

Beyond the cards: the flag of a listing, and its "Verified host" badge, now lie on an opaque `bg-panel`. The check measures a tint over a surface, but these lay over the photo, where no text colour can be promised a contrast.

## Related

- [consumer-requests-of-december-2026-what-was-declined-or-chan](../decisions/consumer-requests-of-december-2026-what-was-declined-or-chan.md): the check reports without failing, and line heights only when set
- [theme-tokens-resolution-chain](../patterns/theme-tokens-resolution-chain.md): how a token reaches a class
- [numeric-spacing-steps-are-not-tailwind-defaults](../scars/numeric-spacing-steps-are-not-tailwind-defaults.md): the trap that T4 documents for users
- [spacing-step-sizes-to-audit](../open-questions/spacing-step-sizes-to-audit.md): sizes in our own components that may have been meant as Tailwind's
- [branded-consumer-theming-and-links](branded-consumer-theming-and-links.md): the plan that added the check

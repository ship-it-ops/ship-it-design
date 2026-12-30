---
type: plan
status: completed
approval: approved
created: 2026-12-29
updated: 2026-12-30
summary: Touch sizes for the controls that ignore touch density (tabs, navigation, menus, pickers, segments, close and dismiss buttons, table sort buttons and checkboxes) through five density tokens and an invisible tap area; a 24px press area on Switch, Checkbox and Radio at every density; an opt-in `size` on Combobox, the date pickers and SearchInput. A Chrome check sends real taps.
author: claude-opus-5-6
tags: [touch, density, accessibility, combobox, tabs, data-table]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@098804f
---

# Plan: Touch sizes for the controls that have none

## Summary

At touch density a `Button`, an `Input` and a `Select` grow to what a finger needs, and most other controls stay as small as with a mouse. This plan gives the rest a 44px area to tap. Controls in rows and lists, such as tabs and menu rows, get a minimum size; small drawn ones, such as a Close button, keep their look and get an invisible area around them. At the default density everything is drawn as today, with two small differences in use: `Switch`, `Checkbox` and `Radio` take a press just outside their edge, and a table with a sticky header leaves a little more room above a row it scrolls to. The biggest risk is an invisible area that takes taps meant for a neighbour or makes a box scroll. Done when `apps/docs-site/scripts/tap-check.mjs`, which sends real taps in Chrome, prints `ok` for every control.

## Context

- **Problem:** of 26 controls measured at both densities, 18 are the same size at both; only those that read density tokens grow. The remove button of a `FileChip` is 9 by 14px, the reveal toggle of `PasswordInput` 14 by 14, a table's sort button 15px high and a menu row or tab 30 to 38px, at touch density too.
- **Why now:** a branded consumer uses its list pages and forms on phones and patches these controls in its own code until the release holds this.
- **Request:** the maintainer, on 2026-12-29: "Yeah go ahead", to writing this plan next and showing it before anything is built.

## Success criteria

- SC-1: With `data-density="touch"`, a tap at a single point up to 21px from the middle, up, down, left and right, reaches each control under Interfaces. (stated)
- SC-2: At the comfortable density each of them is drawn at the size it has today. (stated)
- SC-3: At the comfortable density a click 11px above or below the middle of a `Switch`, `Checkbox` or `Radio` toggles it, and the control looks as it does today. (stated)
- SC-4: `Combobox`, `DatePicker`, `DateRangePicker` and `SearchInput` take an optional `size` that follows the field sizes, and `Combobox` takes `className`. (stated)

## Non-goals

- A 44px area on an inline `TextLink`: in running text it would take taps from the lines above and below, and WCAG 2.5.8 exempts it.
- A larger small `Button` (36px) or `Chip` (32px): those values were chosen, and an app can change them with `density.touch.controlHSm` and `density.touch.chipH`.
- Board drag handles, which are 44px already.
- The thumb of `Slider`: its whole track takes a press. The days of a calendar, the buttons of `Rating`, `Pagination` and `Stepper`: nobody has asked, and each needs its own layout.
- The width of a `NavItem` in a collapsed rail (36px): the rail is 56px wide, and its height does grow.
- The remove buttons of `Tag` and `Chip`: they sit in rows that wrap, where a 44px area would cover the next tag. `Chip` has its own token, `chipRemoveSize`. The buttons of `Lightbox` are 44px already.
- Which of two neighbours a finger near their shared edge presses: Chrome chooses (F-10).
- Layout that follows the pointer: density changes sizes only.

## Constraints

- No export, prop or prop value is renamed or removed ([prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md)); every new prop is optional.
- Sizes are density tokens read from the nearest `data-density` ([density-is-a-scope-attribute](../decisions/density-is-a-scope-attribute.md)).
- Every changeset is a `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)) and names a visible change in a sentence starting "Behaviour change:".
- The repository is public: tracked files say "a branded consumer" and carry no request numbers.
- No commit signature; stage by path; no `git stash`.

## Facts and assumptions

The measurements were made on 2026-12-29 with the source of `098804f`.

### Facts

- F-1: ran: a page with one of each control from the package's source, measured in Chrome → comfortable and touch alike: `Tab` 38px high (pill 30), `SectionNav` link 38, `NavItem` 32, `NavBar` link 32, segment 26 (small 22), `Combobox` box and both date triggers 38, `BackLink` 18, reveal toggle 14 by 14, sort button 15, `Alert` and `Banner` dismiss 24, `FileChip` remove 9 by 14.
- F-2: ran: the same page → comfortable, then touch: `Switch` 36 by 20 then 50 by 30, small 28 by 16 then 44 by 26; `Checkbox` and `Radio` 16 then 22; `Select` 34 high then 52; `Button` 32 then 44.
- F-3: a token has two values, and the nearest `data-density` picks one, `auto` by a coarse pointer — evidence: `packages/tokens/src/density.ts:1`, `packages/tokens/src/emit-css.ts:220`.
- F-4: `checkMinH` already uses `auto` as a comfortable `min-height` — evidence: `packages/tokens/src/density.ts:90`.
- F-5: a test pins the number of tokens — evidence: `packages/tokens/src/density.test.ts:32`.
- F-6: `--field-text-md` is `--font-size-body` at the comfortable density, the size of `text-body` — evidence: `packages/tokens/src/density.ts:59`.
- F-7: an invisible area by pseudo-element is in use already — evidence: `packages/ui/src/components/ScrollArea/ScrollArea.tsx:43`.
- F-8: the three menus share one class list for an item — evidence: `packages/ui/src/utils/menu-item.ts:24`.
- F-9: the table's checkboxes are native inputs, which draw no pseudo-element — evidence: `packages/ui/src/patterns/DataTable/DataTable.tsx:755`, `packages/ui/src/patterns/DataTable/DataTable.tsx:878`.
- F-10: ran: a prototype of T6 in Chrome with touches of radius 0, 1, 8 and 15px → at radius 0 every point up to 21px reaches its own checkbox; with a radius, a touch 19px from the middle can go to the next row's checkbox, whether the area is a pseudo-element or a real 44px box. Up to 16px it never does.
- F-11: ran: the same prototype → header row 34.5px, then 44; `md` body row 39, then 48; `lg` body row 48.5, then 56.5; selection column 40, then 46; at the comfortable density all as today.
- F-12: ran: a reviewer's prototype of the other tasks in Chrome → the areas of `Switch`, `Checkbox`, `Radio`, `Alert`, `Banner`, `FileChip` and `PasswordInput` reach all five points, `Dialog` and `Drawer` do not clip theirs, and `auto` changes no size at the comfortable density.
- F-13: portalled content takes the density of the document: a menu item opened from a touch region stays 30px high — evidence: `docs/agent/decisions/density-is-a-scope-attribute.md:85`.

### Assumptions

- A-1: no box around the buttons of T5 that were not tried (toast, `ListingDetail`, `AppShell`, `NavBar`) clips their area. If wrong, that button grows instead. Settled by T5.
- A-2: Safari and Firefox lay the areas out as Chrome does. If wrong, some controls stay hard to tap there and look as they do today. Settled by a person before the release.

## Approach

**Chosen:** two mechanisms, both driven by density tokens. A control in a row or a list gets a minimum height, because an invisible area there would overlap its neighbours. A small drawn control gets a centred pseudo-element, because growing it would change the design. The deciding factor is SC-2: with the comfortable values `auto` and `0px` neither does anything at the default density.

- **Growing everything:** rejected. A 44px switch or Close button changes the look of every dialog and form at touch density.
- **Invisible areas everywhere:** rejected. Menu rows and tabs touch each other, so each area would take taps from the next.
- **`pointer-coarse:` classes:** rejected by the density decision: an app could not set the density of a region or change the value.

### Visible changes

- V-1: at touch density, tabs, section links, navigation rows, segments, menu rows, options and back links are at least 44px high, and tabs, segments and back links at least 44px wide.
- V-2: at touch density, `Combobox` and the date triggers are 52px high with 15px text, as `Input` is.
- V-3: at touch density, a table's header row is 44px high instead of about 35; a row with a checkbox 48px instead of 39 (large tables 57 instead of 49); and the checkboxes are drawn at 22px instead of 13.
- V-4: at every density, a press up to 12px from the middle of a `Switch`, `Checkbox` or `Radio` toggles it. One at the very edge of a scrolling box without padding can make that box scroll by up to 4px.
- V-5: at touch density, a tap near a Close, dismiss, reveal, remove, menu or collapse button presses it.
- V-6: at touch density, a `Switch` with its label takes 44px of height, as `Checkbox` does.
- V-7: at every density, a table with a sticky header that scrolls to a focused row leaves 12px more above it.

An app sees V-1, V-2, V-3, V-5 and V-6 only where it sets `data-density` to `touch`, or to `auto` on a touch device.

## Risks and rollback

- R-1: an area takes taps meant for something beside it. T2 checks stacked toggles, T5 a dialog's title and a drawer's action, T6 a table's rows.
- R-2: an area makes its box scroll, in either direction. In a box without padding it does, by up to 4px at the comfortable density and 11px at touch density: accepted, and written in the changeset. In the boxes the components draw it must not: T5's `tap-area-fits`.
- R-3: a menu or a list of options grows past a short window. They scroll already; `picker-check.mjs` covers the long list.
- **Rollback:** one commit per task; an app can set a token back, such as `--density-touch-tap-min: auto` in CSS.

## Specification

### Requirements

- FR-1: Five density tokens: `tapMin`, `tapArea`, `toggleTapArea`, `pickerMinH`, `tableCheckSize`. (SC-1, SC-2)
- FR-2: One shared pair of class strings draws the invisible area. (SC-1)
- FR-3: `Switch`, `Checkbox` and `Radio` have a 24px area, 44px at touch density, and stacked ones do not take each other's taps. (SC-1, SC-3)
- FR-4: `Combobox`, `DatePicker` and `DateRangePicker` are 52px high at touch density. (SC-1, SC-2)
- FR-5: The `size` prop on those three and `SearchInput`; `className` on `Combobox`. (SC-4)
- FR-6: The controls of T4 have the minimum size. (SC-1)
- FR-7: The buttons of T5 have the area. (SC-1)
- FR-8: A table's sort buttons and checkboxes take a 44px tap, and a sticky header covers no focused row. (SC-1)
- FR-9: A Chrome script sends real taps and prints drawn sizes; the touch page documents the result. (SC-1, SC-2)

### Acceptance criteria

- AC-1 (FR-1, FR-2): `density.test.ts` pins the five values; `tap-area.test.ts` pins the classes.
- AC-2 (FR-9): `tap-check.mjs` fails for `switch`, `combobox`, `tab`, `dialog-close` and `shell-collapse` in T1 and passes for every name in T7.
- AC-3 (FR-3): `tap-check.mjs --only switch,switch-sm,checkbox,radio` prints `ok`.
- AC-4 (FR-3): `layout-check.mjs --only toggle-area` prints `ok`, and failed before the change.
- AC-5 (FR-4): `tap-check.mjs --only combobox,combobox-option,date-picker,date-range-picker` prints `ok`.
- AC-6 (FR-5): tests render each size and compare its height classes with `Select`'s; one test shows that `SearchInput` puts no `size` attribute on its input.
- AC-7 (FR-6): `tap-check.mjs` prints `ok` for the fourteen names in T4.
- AC-8 (FR-7): `tap-check.mjs` prints `ok` for the eleven names in T5, and `tap-area-fits` prints `ok`.
- AC-9 (FR-8): `tap-check.mjs --only sort-button,select-all,select-row` and `layout-check.mjs --only table-touch` print `ok`; a test shows that a click on the label selects the row and does not open it.
- AC-10 (FR-1): the comfortable column of `tap-check.mjs --sizes` is the same after T7 as in T1.

### Non-functional targets

- 44 by 44px at touch density: `--touch-min`, from the design system's own token. 24 by 24px for the toggles: WCAG 2.5.8.

### Interfaces and data shapes

```ts
type FieldSize = 'sm' | 'md' | 'lg';
// New and optional: ComboboxProps.size, ComboboxProps.className, DatePickerProps.size,
// DateRangePickerProps.size, SearchInputProps.size
```

| Token            | Comfortable | Touch              | Used for                                        |
| ---------------- | ----------- | ------------------ | ----------------------------------------------- |
| `tapMin`         | `auto`      | `var(--touch-min)` | minimum height and width; height of table cells |
| `tapArea`        | `0px`       | `var(--touch-min)` | the invisible area                              |
| `toggleTapArea`  | `24px`      | `var(--touch-min)` | the area of the three toggles                   |
| `pickerMinH`     | `auto`      | `52px`             | `Combobox` and the date triggers                |
| `tableCheckSize` | `auto`      | `22px`             | the native boxes of a table                     |

The names of `tap-check.mjs`:

| Mechanism          | Names                                                                                                                                                                                                                            |
| ------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Reads tokens today | `button`, `input`, `select`                                                                                                                                                                                                      |
| Toggle area        | `switch`, `switch-sm`, `checkbox`, `radio`                                                                                                                                                                                       |
| Picker height      | `combobox`, `date-picker`, `date-range-picker`                                                                                                                                                                                   |
| Minimum size       | `combobox-option`, `tab`, `tab-pill`, `section-nav`, `nav-item`, `nav-section`, `nav-bar`, `nav-bar-item`, `nav-bar-group`, `segment`, `segment-sm`, `menu-item`, `menubar-trigger`, `select-option`, `back-link`                |
| Tap area           | `dialog-close`, `drawer-close`, `listing-close`, `alert-dismiss`, `banner-dismiss`, `toast-dismiss`, `password-reveal`, `file-remove`, `shell-menu`, `shell-collapse`, `nav-bar-menu`, `sort-button`, `select-all`, `select-row` |

### Edge cases

- **Two toggles close together:** at the comfortable density radios in a group are 24px apart, so the areas meet and do not overlap. At touch density each row is 44px high, `Switch` from T2 on (T2's check).
- **Two small buttons side by side:** where areas overlap, the later one in the page gets the tap. A drawer's Close area reaches 1px over an action beside it; T5 checks the action's middle.
- **A comfortable region inside a touch page:** the nearest `data-density` wins, for the areas too. `PhoneInput` holds its contents at comfortable, and stays as it is.
- **A disabled control:** its area takes the press and does nothing, as the control does.
- **A menu drawn in a portal:** it takes the density of the document, a recorded limit of the density decision.

## Verification

- **Setup:** `pnpm install --frozen-lockfile`; Google Chrome installed.
- **Baseline at `fd6c2c8`:** 53 of 53 tasks pass; ui 3,390 tests; `picker-check.mjs` 10, `overlay-check.mjs` 14, `layout-check.mjs` 10 lines, all `ok`.
- **Final check:** `pnpm exec turbo run build test typecheck lint --force` → passes; the four Chrome scripts → every line `ok`; `pnpm exec changeset status` → nothing above `patch`. SC-1 by AC-2; SC-2 by AC-10; SC-3 by AC-4; SC-4 by AC-6.
- **By a person, before the release:** a finger on an iPhone and an Android phone; Safari and Firefox.

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root; run any command with an unquoted glob or a loop under `bash -c '…'`.
- Tests need built dependencies: `pnpm exec turbo run test --filter=<package>` builds them first. To run one file: `pnpm exec turbo run build --filter=@ship-it-ui/ui^... && pnpm --filter @ship-it-ui/ui exec vitest run <path inside packages/ui>`. Do not run a docs build and the ui tests as two commands at once: both write `packages/ui/dist`.
- Tests use vitest with explicit imports, React Testing Library, `userEvent`, and `vitest-axe` where the file already does. Write the new tests first, run them on the unchanged code and say in your report which failed. Find elements by role and name. jsdom has no layout and loads no Tailwind CSS: stub sizes on the element, as `packages/ui/src/components/Dialog/Drawer.test.tsx` and `packages/ui/src/patterns/SectionNav/SectionNav.test.tsx` do, and assert class tokens.
- eslint-plugin-react-hooks v7 is strict here: do not read or write a ref during render, and do not set state in an effect to follow a prop; keep the previous value in state and compare during render ([derive-during-render-stale-clear](../patterns/derive-during-render-stale-clear.md)).
- Components: `className` merged with `cn`; semantic token classes only; logical properties (`ps-`, `start-`) in new classes. Write a class that reads a CSS variable with brackets, `gap-[var(--x,12px)]`, because the configured `tailwind-merge` does not know the parenthesis form. Spacing steps 5, 6 and 8 are 22, 28 and 40px here: for a fixed size write a bracket value. Write responsive classes out in full, never built from a variable, or Tailwind does not generate them.
- Every new prop is optional and has a JSDoc comment (the docs props tables are built from them). Remove or rename no export, prop or value. An app that passes none of the new props must get today's markup and classes, except where the card names a visible change.
- An example is `apps/docs-site/examples/<component>/<name>.tsx` with `'use client'` and a default export, shown on its docs page with `<LivePreview example="<component>/<name>" />`. After a docs build, `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0.
- A Chrome check of a layout is a module `apps/docs-site/scripts/layout-checks/<name>.mjs` that exports `name` and an async `run(page, helpers)`, like those in `apps/docs-site/scripts/overlay-checks/`. `layout-check.mjs` finds the modules in that folder by itself. Run it on a fresh docs build: `node apps/docs-site/scripts/layout-check.mjs --only <name>`. Show each new check failing first, on the unchanged component or with the new option taken out of its example, and put that `FAIL` line in your report. Never loosen what a check requires to make it pass. An example on a docs page sits in a pane, `.docs-preview`, that scrolls sideways by itself below 768px, so the document stays as wide as the window whatever the example does. To check that something does not widen the page, require the pane's `scrollWidth` to be no more than its `clientWidth`.
- A changeset is a new file `.changeset/<name>.md`: `---`, one line `'<package>': patch` per package, `---`, a blank line, then plain sentences for someone using the component. Start a visible change with "Behaviour change:".
- The repository is public: name no consumer or outside product, and no request number. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- No new dependency. Format what you touch: `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it. Do not edit `docs/agent/`, `.private/` or files outside your card. Stage by path; never `git add -A` or `git add .`; never `git stash`.
- A size that differs between the densities is a token in `packages/tokens/src/density.ts`, read as `min-h-[var(--tap-min)]`; never a second column of touch classes, a `pointer-coarse:` size or a `density` prop ([density-is-a-scope-attribute](../decisions/density-is-a-scope-attribute.md)). At the comfortable density every size stays as it is today, unless the card says otherwise: `apps/docs-site/scripts/tap-check.mjs --sizes` (T1) shows it.

### T1 — The tokens, the tap area and a check that sends real taps

- **Depends on:** none
- **Covers:** FR-1, FR-2, FR-9, AC-1, AC-2
- **Files:** `packages/tokens/src/density.ts` (modify), `packages/tokens/src/density.test.ts` (modify), `packages/tokens/scripts/__snapshots__/build-css.test.ts.snap` (modify), `packages/ui/src/utils/tap-area.ts` (new), `packages/ui/src/utils/tap-area.test.ts` (new), `packages/ui/src/utils/field-size.ts` (new), `packages/ui/src/components/Select/Select.tsx` (modify), `apps/docs-site/examples/touch/controls.tsx` (new), `apps/docs-site/app/(docs)/foundations/touch/page.mdx` (modify), `apps/docs-site/scripts/page-checks.mjs` (modify), `apps/docs-site/scripts/tap-check.mjs` (new)
- **Do:**
  - Add five tokens to `density`, comfortable then touch: `tapMin` `auto`, `var(--touch-min)`; `tapArea` `0px`, `var(--touch-min)`; `toggleTapArea` `24px`, `var(--touch-min)`; `pickerMinH` `auto`, `52px`; `tableCheckSize` `auto`, `22px`. Correct the count in `density.test.ts` from 62 to 67 and pin the five.
  - `tap-area.ts` exports two private class strings, `TAP_AREA` and `TOGGLE_TAP_AREA`: `after:absolute after:top-1/2 after:left-1/2 after:-translate-x-1/2 after:-translate-y-1/2 after:content-['']` with `after:h-[max(100%,var(--tap-area))] after:w-[max(100%,var(--tap-area))]` (or `--toggle-tap-area`). Write both out in full, so that Tailwind generates them. The control must be positioned; neither string sets that, because a Close button is `absolute` already.
  - Move `triggerClasses` out of `Select.tsx` into `field-size.ts` as `FIELD_SIZE_CLASSES`, private to the package, with a type `FieldSize`. `Select` renders the same classes as before.
  - The example shows one of every control named below, 60px apart, each in `<div data-tap="<name>">`; a control that opens something has its trigger there. It sets no `data-density`. The dialog has a title at least 60px from its Close button; the drawer has a title, one action and its Close button. Show it on the touch page. `shell-menu` and `shell-collapse` are measured on `/demo/app-shell` instead, and `nav-bar`, `nav-bar-item` and `nav-bar-menu` may be measured on the `NavBar` docs page if they do not fit in the example.
  - The names, and what each is where the name does not say it. Read tokens today: `button`, `input`, `select` (its trigger). Toggles: `switch`, `switch-sm` (`size="sm"`), `checkbox`, `radio`. Pickers: `combobox` (its box), `date-picker` and `date-range-picker` (their triggers). Minimum size: `combobox-option`, `tab`, `tab-pill` (`variant="pill"`), `section-nav` (a link), `nav-item`, `nav-section` (the toggle of a collapsible one), `nav-bar` (a horizontal link), `nav-bar-item` (a link in an open dropdown), `nav-bar-group` (the button of an item with children in the vertical layout), `segment`, `segment-sm`, `menu-item` (`DropdownMenu`), `menubar-trigger`, `select-option`, `back-link`. Tap area: `dialog-close`, `drawer-close`, `listing-close` (`ListingDetail`), `alert-dismiss`, `banner-dismiss`, `toast-dismiss`, `password-reveal`, `file-remove`, `shell-menu` and `shell-collapse` (`AppShell`'s phone menu button and rail collapse button), `nav-bar-menu` (the phone menu button of a responsive `NavBar`), and in a selectable, sortable `DataTable` `sort-button`, `select-all`, `select-row`.
  - `page-checks.mjs`: `runPageChecks` takes an optional third argument, the arguments to parse (default `process.argv.slice(2)`), and a check whose `run` returns a string has it printed after `ok <name>`. The existing scripts print what they print today.
  - `tap-check.mjs` has one check per name, with the page, the window and, for a control that must be opened, the trigger to press and the role to wait for. A window is 390 by 844, and 1100 by 844 for `shell-collapse`, `nav-bar` and `nav-bar-item`. The check sets `data-density="touch"` on `<html>`, because portalled content takes the density of the document. It scrolls the control to the middle and, for the middle and the points 21px from it in each direction, sends a touch of radius 0 (`Emulation.setTouchEmulationEnabled` and `Input.dispatchTouchEvent` through a CDP session). A capturing listener for `click` records the event's path and calls `preventDefault` and `stopImmediatePropagation`, so that nothing is dismissed. A `Combobox` option is chosen on `mousedown`: for `combobox-option` listen for that instead, and open the list again for each point. A point counts when the control or its label is in the path. The check fails with the points missed.
  - `--sizes`, which can go with `--only`, prints `ok <name> <width>x<height> <width>x<height>`, drawn at comfortable and at touch density, in place of tapping.
  - Put in your report the `FAIL` line of every name that fails and the whole output of `--sizes`.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/tokens --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/tap-check.mjs --only button,input,select` → `ok` for the three, which read tokens today; `node apps/docs-site/scripts/tap-check.mjs --only switch,combobox,tab,dialog-close,shell-collapse` → a `FAIL` line with missed points for each, none `could not run`, and exit 1; `node apps/docs-site/scripts/layout-check.mjs` → ten `ok`
- **Kind:** code · **Size:** L · **Reversibility:** safe

### T2 — Switches, checkboxes and radios

- **Depends on:** T1
- **Covers:** FR-3, AC-3, AC-4
- **Files:** `packages/ui/src/components/Switch/Switch.tsx` (modify), `packages/ui/src/components/Checkbox/Checkbox.tsx` (modify), `packages/ui/src/components/Radio/Radio.tsx` (modify), `packages/ui/src/test/density-toggles.test.tsx` (modify), `apps/docs-site/examples/touch/toggles.tsx` (new), `apps/docs-site/app/(docs)/components/switch/page.mdx` (modify), `apps/docs-site/scripts/layout-checks/toggle-area.mjs` (new), `.changeset/toggles-take-a-nearby-press.md` (new)
- **Do:**
  - Each control button gets `relative` and `TOGGLE_TAP_AREA`; what is drawn does not change. The label stays its own click target.
  - `Switch`'s outer `span` gets `min-h-[var(--check-min-h)]`, which `Checkbox` and `Radio` have already. Without it, at touch density, a tap just below one switch toggles the next.
  - The example, on the switch page, sets no density: two switches, two checkboxes and two radios of a `RadioGroup`, each pair stacked 8px apart. Check `toggle-area` runs on it with a mouse at the comfortable density: a click 11px above and 11px below the middle of the first of each pair toggles the first and not the second. Then with `data-density="touch"` on `<html>` and touches of radius 0, 21px above and below: the same.
  - Changeset, marked "Behaviour change:": at every density a press up to 12px from the middle now toggles the control, and at touch density a `Switch` with its label is 44px high. Say that a control at the very edge of a box that scrolls and has no padding can make that box scroll by 4px, and that padding or `--density-comfortable-toggle-tap-area: 0px` prevents it.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/tap-check.mjs --only switch,switch-sm,checkbox,radio` → `ok` for each name; `node apps/docs-site/scripts/layout-check.mjs --only toggle-area` → `ok toggle-area`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T3 — Comboboxes, date pickers and the search field

- **Depends on:** T1
- **Covers:** FR-4, FR-5, AC-5, AC-6
- **Files:** `packages/ui/src/patterns/Combobox/Combobox.tsx` (modify), `packages/ui/src/patterns/Combobox/Combobox.test.tsx` (modify), `packages/ui/src/patterns/DatePicker/DatePicker.tsx` (modify), `packages/ui/src/patterns/DatePicker/DatePicker.test.tsx` (modify), `packages/ui/src/patterns/DateRangePicker/DateRangePicker.tsx` (modify), `packages/ui/src/patterns/DateRangePicker/DateRangePicker.test.tsx` (modify), `packages/ui/src/components/Input/SearchInput.tsx` (modify), `packages/ui/src/components/Input/SearchInput.test.tsx` (modify), `apps/docs-site/app/(docs)/patterns/combobox/page.mdx` (modify), `.changeset/pickers-follow-the-field-sizes.md` (new)
- **Do:**
  - Without `size`: the box of `Combobox` and the two triggers get `min-h-[var(--picker-min-h)]` and `text-[length:var(--field-text-md)]` in place of `text-body`, which is the same size at the comfortable density. Their padding stays.
  - With the new optional `size?: FieldSize` they take `FIELD_SIZE_CLASSES[size]` and `rounded-[var(--field-radius)]` in place of their padding, minimum height, text size and radius. In `Combobox` write `pe-[32px]`, the room for the arrow, after them: `cn` drops it if it comes first.
  - `Combobox` takes `className`, merged onto its outermost element, beside `width`.
  - `SearchInput` takes the same `size`. `size` is a native attribute of `input`, a number: leave it out of the extended type, and pass no `size` to the element. Without it the search tokens are read, as today.
  - Options of `Combobox` get `min-h-[var(--tap-min)]`, with their text centred when there is one line. The list measures an option before it scrolls to it, so that needs no change: add a test that the last option is still revealed by the arrow keys, with stubbed heights of 44.
  - The Combobox page: one paragraph on `size` and `className`, and what the box does at touch density. The touch page is T7's.
  - Changeset, marked "Behaviour change:" for touch density. A `size` is opt-in.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/tap-check.mjs --only combobox,combobox-option,date-picker,date-range-picker` → `ok` for each name; `node apps/docs-site/scripts/picker-check.mjs` → ten `ok`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T4 — Tabs, navigation, segments, menus and back links

- **Depends on:** T1
- **Covers:** FR-6, AC-7
- **Files:** `packages/ui/src/patterns/Tabs/tab-styles.tsx` (modify), `packages/ui/src/patterns/Tabs/Tabs.test.tsx` (modify), `packages/ui/src/patterns/Sidebar/Sidebar.tsx` (modify), `packages/ui/src/patterns/Sidebar/Sidebar.test.tsx` (modify), `packages/ui/src/patterns/NavBar/NavBar.tsx` (modify), `packages/ui/src/patterns/NavBar/NavBar.test.tsx` (modify), `packages/ui/src/components/SegmentedControl/SegmentedControl.tsx` (modify), `packages/ui/src/components/SegmentedControl/SegmentedControl.test.tsx` (modify), `packages/ui/src/utils/menu-item.ts` (modify), `packages/ui/src/utils/menu-item.test.tsx` (modify), `packages/ui/src/patterns/Menubar/Menubar.tsx` (modify), `packages/ui/src/components/Select/Select.tsx` (modify), `packages/ui/src/components/BackLink/BackLink.tsx` (modify), `packages/ui/src/components/BackLink/BackLink.test.tsx` (modify), `.changeset/navigation-and-menus-on-touch.md` (new)
- **Do:**
  - `min-h-[var(--tap-min)]` on: both tab variants (`SectionNav` and `MarkdownField` share them); `NavItem` and the toggle of a collapsible `NavSection`; in `NavBar` the horizontal links and dropdown buttons, the links inside a dropdown and the group buttons of the vertical layout; `MENU_ITEM_BASE`; the items and triggers of `Menubar`; `Select` options; `BackLink`. Tabs, segments and `BackLink` also get `min-w-[var(--tap-min)]`; tabs and segments `justify-center`, which the vertical layout already overrides.
  - `SegmentedControl`'s root keeps `h-7` and `h-9` and gets `min-h-fit`, and its segments get the minimum height; `Menubar`'s bar keeps `h-[30px]` and gets `min-h-fit`. Do not turn the heights into minimums: in a row beside something taller the control would stretch, and a caller's own `h-*` would stop working.
  - An item that is `flex` centres its text; one that is not gets `inline-flex items-center` only if its text would sit at the top.
  - Changeset, marked "Behaviour change:" for touch density. Say that a caller who gives a `SegmentedControl` a height at touch density can drop it.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/tap-check.mjs --only tab,tab-pill,section-nav,nav-item,nav-section,nav-bar,nav-bar-item,nav-bar-group,segment,segment-sm,menu-item,menubar-trigger,select-option,back-link` → `ok` for each name; `node apps/docs-site/scripts/layout-check.mjs` → `ok` for every check
- **Kind:** code · **Size:** L · **Reversibility:** safe

### T5 — Close, dismiss, reveal and remove buttons

- **Depends on:** T1, T4
- **Covers:** FR-7, AC-8
- **Files:** `packages/ui/src/components/Dialog/Dialog.tsx` (modify), `packages/ui/src/components/Dialog/Drawer.tsx` (modify), `packages/ui/src/patterns/Alert/Alert.tsx` (modify), `packages/ui/src/patterns/Banner/Banner.tsx` (modify), `packages/ui/src/components/Toast/Toast.tsx` (modify), `packages/ui/src/components/Input/PasswordInput.tsx` (modify), `packages/ui/src/patterns/FileChip/FileChip.tsx` (modify), `packages/ui/src/patterns/ListingDetail/ListingDetail.tsx` (modify), `packages/ui/src/patterns/AppShell/AppShell.tsx` (modify), `packages/ui/src/patterns/NavBar/NavBar.tsx` (modify), `packages/ui/src/test/density-buttons.test.tsx` (modify), `apps/docs-site/scripts/layout-checks/tap-area-fits.mjs` (new), `.changeset/small-buttons-on-touch.md` (new)
- **Do:**
  - Each of these buttons gets `TAP_AREA`, and `relative` unless it is positioned: Close of `Dialog`, `Drawer` and `ListingDetail`; dismiss of `Alert`, `Banner` and the toast; the reveal toggle of `PasswordInput`; remove of `FileChip`; the menu and collapse buttons of `AppShell`; the phone menu button of `NavBar`. Nothing drawn changes.
  - Check `tap-area-fits`, on T1's example, 390 by 844, `data-density="touch"` on `<html>`: the document, the dialog, the drawer, the alert and the file chip, each in a box with 16px of padding, scroll no further in either direction than with the `::after` areas switched off by an added style; a tap on the dialog's title does not close it; a tap on the middle of the drawer's action reaches the action.
  - If a box clips the area so that a tap 21px from the middle misses, stop and report the box and the numbers. Do not change the box's `overflow`.
  - Changeset, marked "Behaviour change:" for touch density.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/tap-check.mjs --only dialog-close,drawer-close,listing-close,alert-dismiss,banner-dismiss,toast-dismiss,password-reveal,file-remove,shell-menu,shell-collapse,nav-bar-menu` → `ok` for each name; `node apps/docs-site/scripts/layout-check.mjs --only tap-area-fits` → `ok tap-area-fits`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T6 — Sort buttons and checkboxes of a table

- **Depends on:** T1
- **Covers:** FR-8, AC-9
- **Files:** `packages/ui/src/patterns/DataTable/DataTable.tsx` (modify), `packages/ui/src/patterns/DataTable/DataTable.test.tsx` (modify), `apps/docs-site/app/(docs)/patterns/data-table/page.mdx` (modify), `apps/docs-site/scripts/layout-checks/table-touch.mjs` (new), `.changeset/tables-on-touch.md` (new)
- **Do:**
  - Every header cell, and every body cell of a table that is `selectable`, gets `h-[var(--tap-min)]`. A cell's height is a minimum and includes its padding, so a header row is 44px at touch density; `auto` changes nothing.
  - The sort button gets `relative` and `TAP_AREA`. Do not widen the button: right-aligned headers end where their numbers end.
  - Wrap the native select-all and row checkboxes in `<label className={cn('relative inline-flex cursor-pointer items-center', TAP_AREA)}>`. The label has no text, so the checkbox keeps its name from `aria-label`. The boxes get `size-[var(--table-check-size)]`, which is `auto` at the comfortable density, the browser's own size.
  - A click on the label must select the row and not open it: the guard for the selection cell covers it; add a test.
  - A sticky header covers a focused row link at touch density, because the scroller leaves 40px. Make `scroll-pt-[40px]` `scroll-pt-[52px]`, at both densities, and update the two assertions in `DataTable.test.tsx` that pin the old value.
  - Check `table-touch` on an example of the table page that is `selectable`, sticky and scrolls (add one if there is none): at touch density the header row is 44 to 45px high, no two checkboxes' areas overlap, a focused row link near the top is wholly below the header, and each right-aligned header ends within 1px of its numbers.
  - The table page: one paragraph on the sizes at touch density.
  - Changeset, marked "Behaviour change:" for touch density.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/tap-check.mjs --only sort-button,select-all,select-row` → `ok` for each name; `node apps/docs-site/scripts/layout-check.mjs --only table-touch,table-flush,table-scroll,table-sort-select` → four `ok`
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T7 — The whole list, and the touch page

- **Depends on:** T2, T3, T4, T5, T6
- **Covers:** FR-9, AC-2, AC-10
- **Files:** `apps/docs-site/app/(docs)/foundations/touch/page.mdx` (modify)
- **Do:**
  - The touch page lists what follows the density, what does not, and the five tokens (`tapMin`, `tapArea`, `toggleTapArea`, `pickerMinH`, `tableCheckSize`). What does not: an inline `TextLink`, the small `Button` (36px) and `Chip` (32px), the remove buttons of `Tag` and `Chip`, the thumb of `Slider`, the days of a calendar, `Rating`, `Pagination` and `Stepper`, and content in a portal, which takes the density of the document. Say also that Chrome may give a finger's tap near the edge between two table rows to the next row. It says today that the pickers do not read the field tokens: correct that. To switch a minimum off, an app sets `--density-touch-tap-min: auto` in CSS, or `density.touch.tapMin: '0px'` in its config, which does not accept `auto`.
  - Run `tap-check.mjs` with no `--only`, and `--sizes`. Put in your report the comfortable column beside the one T1 recorded: they must be equal.
- **Verify:** `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/tap-check.mjs` → every line `ok`, exit 0
- **Kind:** code · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: The tokens, the tap area and a check that sends real taps"]
  T2["T2: Switches, checkboxes and radios"]
  T3["T3: Comboboxes, date pickers and the search field"]
  T4["T4: Tabs, navigation, segments, menus and back links"]
  T5["T5: Close, dismiss, reveal and remove buttons"]
  T6["T6: Sort buttons and checkboxes of a table"]
  T7["T7: The whole list, and the touch page"]
  T1 --> T2
  T1 --> T3
  T1 --> T4
  T1 --> T5
  T4 --> T5
  T1 --> T6
  T2 --> T7
  T3 --> T7
  T4 --> T7
  T5 --> T7
  T6 --> T7
```

- Wave 1: T1
- Wave 2: T2, T3, T4, T6 (can run in parallel)
- Wave 3: T5
- Wave 4: T7
- Critical path: T1 → T4 → T5 → T7

## Open questions

- OQ-1 (non-blocking): `Slider`, calendar days, `Rating`, `Pagination` and `Stepper` at touch density. Left out until someone asks.

## Audit

One independent reviewer, 2026-12-30, prototyped T2 to T6 in Chrome and read the cards cold. It judged the approach sound and found six blocking faults, all in the cards; each changed the plan.

- The example could not show menus and dialogs at touch density, one shell button does not exist at 390px, and `--sizes` could not run in the shared runner: T1 now sets the density on the document, gives each name its window, and changes `page-checks.mjs`.
- The table's boxes would have changed size at the default density, its rows would have grown by 26px, and a sticky header would have covered a focused row: T6 is redesigned (cell heights, areas and one more token) and was tried in Chrome by the planner (F-10, F-11).
- Also changed: heights kept in `SegmentedControl` and `Menubar`; a minimum height for `Switch`; a minimum width for `BackLink`; the rest of `NavBar`, the toast and `ListingDetail`; the scrolling an area can cause is stated; 15px, not 16px, in V-2.
- Not covered: Safari, Firefox, a real phone, forced colours, right-to-left, `data-density="auto"` on a coarse pointer, and the new `size` props, which nobody has prototyped. The revised cards have been read by the planner only.
- The checker warns that T1 and T4 are large. T1 stays whole because its check proves its tokens; T4 is one class on many controls.

## Status

Approved by the maintainer on 2026-12-30, to be built on `consumer-requests-2026-12` and pushed there as each part passes. No pull request and no release.

**Built on 2026-12-30**, all seven tasks, `dbdecdb` to `7692eaa`, pushed to the branch.

Still to be shown, by a person: a real phone and a real finger, Safari, Firefox, and a screen reader. The taps were sent by Chrome's touch emulation as single points.

| Task                                            | Commits              |
| ----------------------------------------------- | -------------------- |
| T1 tokens, shared classes, `tap-check.mjs`      | `dbdecdb`            |
| T2 toggles                                      | `be01bc6`            |
| T3 pickers and search field                     | `1f39901`            |
| T4 navigation                                   | `97ae71f`, `04c8733` |
| T5 close, dismiss, reveal, remove, menu buttons | `2c6ce76`            |
| T6 tables                                       | `31e8ad0`, `ce48fc9` |
| T7 touch page                                   | `125e217`            |
| Fixes after the review                          | `a35e320`, `7692eaa` |

Checks on `7692eaa`: 53 of 53 build, test, typecheck and lint tasks uncached (ui 3,473 tests); `picker-check.mjs`, `overlay-check.mjs` and `layout-check.mjs` pass; `tap-check.mjs` passes for all 39 controls, four whole runs in a row; `tap-check.mjs --sizes` gives the same 39 comfortable sizes as before the work; every changeset is a patch.

On a busy computer a Chrome check may print "could not run: … Timeout", and jsdom tests may pass their 5 seconds. Earlier full runs stopped on that in the `shipit` and `next` packages, and `tap-check.mjs` on a different control each time. `turbo run … --concurrency=3` finished on the same computer.

Deviations from the cards:

- A tab is not drawn 44px wide. Centring its label, which that needs, would have moved the label of a tab that its caller stretches. A short tab has an area instead, in an element of its own (`TabTapArea`): the `after:` classes covered what a label holds, such as a tooltip, and clashed with an underline drawn by a caller's `after:`. A `Tab` with `asChild` has no area.
- A sort button's area lies behind the header's content for the same reason. In the last column of a flush table it starts at the button's end edge, so it adds no empty scroll; a tap reaches 11px towards the end there, not 21px.
- `SearchInput` no longer passes on the native `size`, a number. A `size` it does not know is ignored.
- `FileChip` with `onRename` has 9px more room before its remove button at touch density.

An independent reviewer read the whole change and then the fixes in `a35e320`. The first reading found the covered tab labels and sort headers, which blocked, and seven smaller faults; all are fixed, or named in a changeset. The second found nothing that blocks. Its points are closed in `7692eaa`, which no reviewer read.

Known limits, accepted:

- A scrolling strip of tabs that ends in a very short tab has about 12px of empty scroll at touch density.
- In a flush table that scrolls, a tap reaches 14px, not 21px, from the middle of a checkbox towards the table's edge.
- Between two table rows, Chrome may give a tap near the shared edge to the next row.
- Controls that became positioned (tabs, section links, `Checkbox`, `Radio`, the buttons of `Alert`, `Banner`, `FileChip` and `PasswordInput`) show through an app's own sticky header that has no `z-index`. The changesets say so.

## Related

- [density-is-a-scope-attribute](../decisions/density-is-a-scope-attribute.md), [size-tokens-and-density-scope](size-tokens-and-density-scope.md) — how density works
- [tabs-tables-rows-and-the-app-shell](tabs-tables-rows-and-the-app-shell.md) — the plan before this one on the same branch
- [consumer-requests-december-2026-programme](../status/consumer-requests-december-2026-programme.md) — the nine plans and what is left

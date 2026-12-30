---
type: plan
status: completed
approval: approved
created: 2026-12-28
updated: 2026-12-29
summary: Combobox shows and keeps its selection (a controlled value shows its label, typing no longer clears it, Escape and blur restore it), opens on a click, and draws its list in a layer of its own; Select lists stay on screen, show an icon arrow, keep a long value on one line and take disabled options and groups; a press anywhere in a text field's box reaches the input. A browser check is written first and fails on today's code.
author: claude-fable-5-2
tags: [combobox, select, input, forms, overlays, touch]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@5d94809
---

# Plan: Combobox keeps and shows its selection, lists that stay on screen, and a text field whose whole box takes the press

## Summary

A branded consumer with many edit forms found that `Combobox` cannot show a saved choice, that its list is cut off inside a scrolling popover, that a long `Select` list runs off the screen, and that most of a text field's box ignores a tap. This plan fixes those in `@ship-it-ui/ui` for every consumer. The Combobox keeps one model for controlled and uncontrolled use: the shown text is derived from the selection unless the user is searching. Its list moves into a positioned layer built on `@radix-ui/react-popper` and a portal. The biggest risk is the Combobox behaviour change (typing no longer clears the selection, and `query` is empty after a pick); it is listed in a changeset and the docs. Done when the tests in each card pass and `apps/docs-site/scripts/picker-check.mjs`, which this plan writes first and which fails on today's code, prints `ok` for every check in Chrome.

## Context

- **Problem:** with `value` controlled, `Combobox` shows nothing, keeps old text when `value` changes, drops the selection on the first keystroke and leaves half-typed text after Escape or blur. A click on a Combobox that already has focus does not open its list, and typing appends to a selected label. Its list is drawn inside the box's own wrapper, so a scrolling ancestor cuts it off and it can end below the window. A `Select` with many options draws a list taller than the window that cannot be scrolled. A `Select`'s arrow is a text character about 4px wide, and a long value wraps over two lines. `Select`'s simple `options` form takes neither disabled options nor groups. A text field's box is 44 to 52px tall under touch density while the `input` inside is about 24px, and a press on the rest of the box does nothing.
- **Why now:** the consumer is converting its forms and would otherwise ship wrappers it throws away. It installs only what is on npm, so a release unblocks it, not a merge. This plan is built first; [overlays-that-return-focus-and-fit-the-window](overlays-that-return-focus-and-fit-the-window.md) builds on it. All the plans for this list of requests land on one branch, `consumer-requests-2026-12`, and are published together in one release (the maintainer, 2026-12-29: "we want one release for all the work").
- **Request:** the maintainer, on 2026-12-28, about the consumer's list of requests: "Please review and identify what needs to be done and plan for it", and then "Go ahead and move forward with what you believe is best".

## Success criteria

- SC-1: A Combobox given a controlled `value` shows that option's label, and the text follows when the caller changes `value`, including to `''`. (stated by the consumer)
- SC-2: Typing in a Combobox that has a selection filters the list and leaves the selection in place. Escape, a press outside, or blur without a pick restores the label and does not call `onValueChange`. Emptying the text clears the selection. (stated, except clearing, which is this plan's answer to "how is a selection cleared")
- SC-3: A Combobox whose caller always passes `value=""` is empty again after a pick. (stated)
- SC-4: After a choice, and after Escape, one click on the box shows the options again; a disabled Combobox stays closed; with a value selected, a click followed by typed letters filters the list to those letters. (stated)
- SC-5: A Combobox's list is not cut off by a scrolling ancestor and stays inside the window: in a window 480px tall every option of a Combobox inside `MoreFilters` can be reached. (stated)
- SC-6: A `Select` of 100 options in a 390 by 844px window keeps its list inside the window, and every option can be reached. (stated)
- SC-7: `Select` and `Combobox` each show an arrow drawn with the icon set, at least 12px wide. (stated)
- SC-8: A `Select` 120px wide draws a 30-letter value on one line, cut short with an ellipsis, starting at the start edge. (stated)
- SC-9: `Select`'s `options` prop accepts `disabled` on an option and groups of options under a heading. (stated)
- SC-10: A press anywhere inside the box of `Input`, `SearchInput` or `PasswordInput`, other than on a control inside it, puts focus in the input; under touch density the area that reaches the input is at least 44px tall at every size. (stated)
- SC-11: Every change an app already using these components will see or feel is written in a changeset and on the docs page. (the repository's rule)

## Non-goals

- A controlled `open` or an `onOpenChange` on `Combobox`, a free-text mode, or multiple selection.
- A `size`, a `className` or a touch height on `Combobox`. They belong to the touch-sizes plan.
- Changing when the list opens on focus. It still opens on focus. The overlays plan adds a way for a drawer to focus a Combobox without opening it.
- Touch sizes for `Select` and `Combobox` options, the password reveal toggle, or any other control. Only the text field's press area is here.
- Changes to the low-level `SelectTrigger` beyond its arrow, or to `MoreFilters` beyond its comment.

## Constraints

- No export, prop or prop value is renamed or removed ([prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md)).
- Every changeset is a `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)) and names a behaviour change as one.
- The repository is public: tracked files say "a branded consumer" and carry no request numbers ([consumer-requests-of-december-2026-what-was-declined-or-chan](../decisions/consumer-requests-of-december-2026-what-was-declined-or-chan.md)).
- No commit signature; stage by path; no `git stash`; no push without the maintainer's go-ahead for this batch.
- Anything visual is checked in a real browser, not by class names alone.

## Facts and assumptions

- F-1: The Combobox's text is seeded once, from `defaultQuery` or `defaultValue`; `value` is never read for it. — `packages/ui/src/patterns/Combobox/Combobox.tsx:184`
- F-2: Typing clears the selection: `if (value !== undefined) setValue('')`. — `packages/ui/src/patterns/Combobox/Combobox.tsx:284`
- F-3: The list opens from focus (`:286`), typing (`:283`) and the arrow keys (`:244`); the input has no click handler. — `packages/ui/src/patterns/Combobox/Combobox.tsx:286`
- F-4: The list is a `ul` inside the wrapper, `absolute top-full`, `max-h-[220px]`, `z-dropdown`. — `packages/ui/src/patterns/Combobox/Combobox.tsx:307`
- F-5: Options choose on `mousedown`, with the default prevented so the input keeps focus. — `packages/ui/src/patterns/Combobox/Combobox.tsx:326`
- F-6: A press outside is detected by `useOutsideClick` on the wrapper, and Escape by `useEscapeWithin`. — `packages/ui/src/patterns/Combobox/Combobox.tsx:202`
- F-7: `useKeyboardList` returns without preventing the default when the list is empty, so Enter with no matches submits an enclosing form. — `packages/ui/src/hooks/useKeyboardList.ts:55`
- F-8: `useControllableState` calls `onChange` only when the new value differs from the current one. — `packages/ui/src/hooks/useControllableState.ts:1` (read whole file)
- F-9: `SelectContent` sets no maximum height. — `packages/ui/src/components/Select/Select.tsx:96`
- F-10: The Select arrow is the character "▾" at 11px, and that literal is allow-listed in the font-size guard, which also fails on an unused entry. — `packages/ui/src/components/Select/Select.tsx:77`, `packages/ui/src/styles/font-size-literals.test.ts:41`
- F-11: Radix Select lays its content out as a flex column, exposes `--radix-select-content-available-height`, and its `SelectValue` discards `className`. — `node_modules/@radix-ui/react-select/dist/index.mjs:529`, `:750`, `:258`
- F-12: `SelectOption` is `string | { value; label }`; `Select` maps options to items and finds an empty-valued option with `hasEmptyOption`. — `packages/ui/src/components/Select/Select.tsx:142`, `:233`
- F-13: `Input`'s wrapper is `flex items-center` at the field height and its `input` is `min-w-0 flex-1` with no stretch; `SearchInput` is built the same way. — `packages/ui/src/components/Input/Input.tsx:86`, `packages/ui/src/components/Input/SearchInput.tsx:67`
- F-14: `clickStartedOnInteractive(event, container, own)` says whether a press started on a control inside `container`; a `data-interactive` container never counts itself. — `packages/ui/src/utils/interactive-target.ts:46`
- F-15: `@radix-ui/react-popper` 1.4.3 is installed and is what `@radix-ui/react-popover` 1.3.4 and Radix Select pin; `packages/ui/package.json` does not list it. It sets `--radix-popper-available-height` and `--radix-popper-anchor-width`. — ran: `node -p "require('./node_modules/@radix-ui/react-popper/package.json').version"` → `1.4.3`
- F-21: A Radix dialog blocks wheel and touch scrolling outside its content and its registered focus-scope branches; `@radix-ui/react-focus-scope` 1.3.4, one copy installed, exports `useFocusScopeBranch`. — `node_modules/@radix-ui/react-dialog/dist/index.mjs:147`
- F-22: `PasswordInput`'s reveal toggle prevents its own `mousedown`, so a press on it leaves focus where it was. — `packages/ui/src/components/Input/PasswordInput.tsx:42`
- F-16: The docs say a Combobox must not go inside `MoreFilters`, whose content scrolls. — `packages/ui/src/patterns/FilterBar/MoreFilters.tsx:25`, `:105`
- F-17: The icon set has `caretDown` and `caretUp`. — `packages/icons/src/icon-manifest.ts:67`
- F-18: A docs example is a file under `apps/docs-site/examples/<component>/` with a default export, shown on a page with `<LivePreview example="select/default" />`. `apps/docs-site/scripts/highlight-check.mjs` is the model for a Chrome check: it serves `apps/docs-site/out` on 127.0.0.1 and drives it with `playwright-core`. — `apps/docs-site/scripts/highlight-check.mjs:27`
- F-19: Baseline: `@ship-it-ui/ui` has 153 test files and 2,830 tests, all passing. — ran: `pnpm exec turbo run test --filter=@ship-it-ui/ui` on `5d94809`
- F-20: No test asserts that `query` equals the label after a pick, or that typing calls `onValueChange('')`. The header comment and the docs page state both. One docs example uses `onQueryChange` as a request key. — `packages/ui/src/patterns/Combobox/Combobox.tsx:28`, `apps/docs-site/examples/combobox/in-field-loading.tsx:20` (the test claim is from an independent read of `Combobox.test.tsx`, not re-run)
- A-1: user-event in jsdom replaces a selection made with `input.select()` when keys are typed. — if wrong: the unit test for "click, then type" cannot show replacement — settled by: T3 (its test asserts the selection range, and the Chrome check shows the replacement)
- A-2: In Chrome, `select()` called from a click handler leaves the text selected after the click that gives focus. — if wrong: typing still appends on the first click — settled by: T3, check `combobox-click-replaces`
- A-3: A portalled list that is a React child of a Radix `Dialog` or `Popover` content counts as inside it for outside-press detection, and gets pointer events under a modal when it sets `pointer-events: auto`. — if wrong: a press on an option closes the overlay or does nothing — settled by: T4 tests inside `Drawer` and `MoreFilters`, and check `combobox-in-more-filters`. An independent read of Radix's dismissable layer found both true.

## Approach

How the Combobox holds its text:

| Option                                                                       | Meets the success criteria?                                                  | Effort | Main risk                                                       | Reversibility | Verdict                                                             |
| ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------ | --------------------------------------------------------------- | ------------- | ------------------------------------------------------------------- |
| A. Derive the shown text: the selection's label unless the user is searching | Yes, SC-1 to SC-4                                                            | M      | callers that read `query` after a pick now get `''`             | a revert      | chosen                                                              |
| B. Copy the label into `query` in an effect when `value` changes             | SC-1 only after an extra render; calls `onQueryChange` for text nobody typed | M      | the lint rule against state set in effects; a flash of old text | a revert      | rejected: SC-1 "follows" with a frame of stale text, and SC-3 fails |
| C. Keep today's model and only seed the text from `value`                    | No: Escape cannot restore a label that typing already cleared                | S      | none                                                            | a revert      | rejected: SC-2                                                      |

How the list is drawn:

| Option                                                                                                                                                                                   | Meets the success criteria?                                         | Effort | Main risk                                                                                                                                                                                                        | Reversibility | Verdict                                                  |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- | ------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- | -------------------------------------------------------- |
| A. `@radix-ui/react-popper` for placement, `createPortal` for the layer, the component's own Escape and outside-press handling, and a focus-scope branch so a modal lets the list scroll | Yes, SC-5                                                           | M      | two new direct dependencies (both already installed)                                                                                                                                                             | a revert      | chosen                                                   |
| B. `@radix-ui/react-popover`                                                                                                                                                             | Placement yes                                                       | M      | its layer dismisses on any Escape that reaches `document`, which breaks the pinned test for two Comboboxes; its focus scope pauses a modal's focus trap while the list is open; its content is a `role="dialog"` | a revert      | rejected: found by an independent read of Radix's source |
| C. Keep the list inline and stop `MoreFilters` scrolling                                                                                                                                 | No: a drawer body still clips it and it still ends below the window | S      | none                                                                                                                                                                                                             | a revert      | rejected: SC-5                                           |

- **Chosen:** A and A. **Deciding factor:** for the text, one rule that behaves the same controlled and uncontrolled; for the list, placement without a second focus scope or dismissable layer around an element that never takes focus.
- **Builds on:** `useControllableState` (`packages/ui/src/hooks/useControllableState.ts`), `useEscapeWithin` (`packages/ui/src/hooks/useEscapeWithin.ts`), `clickStartedOnInteractive` (`packages/ui/src/utils/interactive-target.ts`), `IconGlyph` from `@ship-it-ui/icons`, the Chrome check `apps/docs-site/scripts/highlight-check.mjs`.
- **Order:** T1 writes the docs examples and the Chrome check and shows it failing. Three chains then run side by side: Combobox (T2 to T5), Select (T6 to T8) and the text field (T9).

Visible changes for an app already using these components, each written into a changeset:

- V-1 `Combobox`: typing no longer clears the selection or calls `onValueChange('')`; emptying the text does.
- V-2 `Combobox`: after a pick `query` is `''` (it was the label), and `onQueryChange('')` fires when a search ends. The box still shows the label.
- V-3 `Combobox`: Escape, a press outside, or blur while a selection exists puts the label back in the box.
- V-4 `Combobox`: a form submitted while the user is typing submits the current selection, not `''`.
- V-5 `Combobox`: a click opens a closed list and selects the shown label; with a selection shown the list opens on every option with the selected one highlighted; Enter with the list open never submits the form.
- V-6 `Combobox`: the list is drawn at the end of `body` (or of the shadow root it is in), above the box when there is no room below, and takes `z-popover`. CSS that reached the list through an ancestor selector no longer does.
- V-7 `Combobox` and `Select`: an arrow drawn as an icon; the Combobox's text has more end padding.
- V-8 `Select`: a list taller than the space available scrolls, with arrow buttons at its ends.
- V-9 `Select`: a long value is cut with an ellipsis and no longer wraps; a `Select` in a row that cannot wrap can now shrink.
- V-10 `SelectLabel` has default classes.
- V-11 Text fields: a press on the box moves focus to the input, and a clickable card or row around a field no longer also acts on that press.

## Risks and rollback

| Risk                                                                                              | Why it matters                                                                                                    | Handled by                                                                                         | How we would notice                   |
| ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------- |
| A stale selection is saved while the box shows other text                                         | Wrong data saved silently                                                                                         | T2 restores the label on every way the list closes; T3 makes Enter with the list open never submit | T2 and T3 tests (AC-3, AC-7)          |
| The label vanishes when a remote list no longer holds the selected option                         | The box looks empty while a value is submitted                                                                    | T2 remembers the picked option's text                                                              | AC-2                                  |
| jsdom passes and a browser differs (text selection on click, layering under a modal, list height) | The fix ships and does not work                                                                                   | T1's Chrome check, run in each card's Verify                                                       | a `FAIL` line                         |
| A press on an option closes the drawer or dialog around the Combobox                              | A form closes mid-edit                                                                                            | T4 tests inside `Drawer` and `MoreFilters`                                                         | AC-10                                 |
| Callers that read `query` after a pick                                                            | They see `''`                                                                                                     | V-2 in the changeset and on the docs page                                                          | a consumer report                     |
| A second copy of `@radix-ui/react-popper` or `@radix-ui/react-focus-scope` after a later bump     | Popper: harmless. Focus scope: the branch hook then does nothing, so the list in a modal stops scrolling by wheel | T4 checks `pnpm why` shows one version of each                                                     | T4 Verify; check `combobox-in-drawer` |
| A list inside a drawer or dialog cannot be scrolled by wheel or touch                             | Options past the fold are keyboard-only in the consumer's main context                                            | T4 registers the layer as a focus-scope branch                                                     | check `combobox-in-drawer`            |

- **Rollback:** revert the commits of the card concerned; nothing persists outside the package.
- **Migration:** N/A — no data, state or schema.

## Specification

### Requirements

- FR-1: The Combobox's shown text is the selected option's text form while a selection with a text form exists and the user is not searching; otherwise it is `query`. (SC-1)
- FR-2: The text form of the option that was picked is remembered, so the label is still shown when `options` no longer holds that option. (SC-1, SC-2)
- FR-3: An option may carry `textValue`, the text form of an option whose `label` is not a string. (SC-1)
- FR-4: Typing sets `query`, starts a search and leaves `value` alone; emptying the text while a selection exists sets `value` to `''`. (SC-2)
- FR-5: Escape, a press outside and blur without a pick close the list, end the search and, when a selection with a text form exists, set `query` to `''`; they do not call `onValueChange`. With no selection the typed text stays. (SC-2)
- FR-6: A pick sets `value`, ends the search and, when the option has a text form, sets `query` to `''`. (SC-2, SC-3)
- FR-7: While the shown text is the selection's label the list holds every option, opens with the selected option highlighted, and the highlighted option is kept in view. (SC-4)
- FR-8: A click on the input opens a closed list unless the Combobox is disabled, and selects the shown label when the selection in the input is collapsed. (SC-4)
- FR-9: Enter with the list open never submits an enclosing form. (SC-2)
- FR-10: The list is drawn in a portal, placed under the box or above it when there is no room, as wide as the box, no taller than 220px or the space available, above a modal's layer, with pointer events on. (SC-5)
- FR-11: Inside a `Drawer`, a `Dialog` or `MoreFilters`, a press on an option picks it and leaves the overlay open, Escape closes only the list, and Tab keeps focus inside a modal. (SC-5)
- FR-12: The list takes the nearest `data-theme` and `data-density` of the box, and is drawn inside the shadow root when the box is in one. (SC-5)
- FR-13: `SelectContent` is no taller than the space available and shows a scroll button at an end that has more options. (SC-6)
- FR-14: `Select` and `Combobox` draw their arrow with `IconGlyph`. (SC-7)
- FR-15: The convenience `Select` keeps its value on one line with an ellipsis, starting at the start edge. (SC-8)
- FR-16: `Select`'s `options` accepts `disabled` on an option and `{ label, options }` groups; an empty-valued option inside a group behaves as one outside. `SelectSeparator` is exported and `SelectLabel` is styled. (SC-9)
- FR-17: `Input` and `SearchInput` stretch their `input` to the box's height, and a primary-button press on the box that did not start on a control inside it moves focus to the input. The box marks itself `data-interactive`. (SC-10)
- FR-18: A Chrome check exists for SC-1 and SC-4 to SC-8 and SC-10, and fails on the code before this plan. (SC-1, SC-4, SC-5, SC-6, SC-7, SC-8, SC-10)
- FR-19: Each visible change V-1 to V-11 is in a changeset, and the docs pages describe the new behaviour. (SC-11)

### Acceptance criteria

- AC-1 (FR-1, FR-3): tests in `Combobox.test.tsx`: a controlled `value` shows its label; re-rendering with another `value` changes the text; `''` empties it; an option with a node `label` and a `textValue` shows the `textValue`. Chrome check `combobox-shows-value` prints `ok`.
- AC-2 (FR-2): test: after a pick, re-rendering with `options` that no longer hold the picked option still shows its label.
- AC-3 (FR-4, FR-5): tests: type then Escape restores the label and `onValueChange` was not called; the same for blur and for a press outside; with nothing selected the typed text stays after Escape.
- AC-4 (FR-4): test: clearing the text calls `onValueChange('')` once and the box stays empty after blur.
- AC-5 (FR-6): tests: a caller that always passes `value=""` sees an empty box after a pick and received `onValueChange` with the picked value; a caller that controls `query` receives `onQueryChange('')` when a typed search ends in a pick.
- AC-6 (FR-7, FR-8): tests: after a pick, one click shows every option with the selected one active; after Escape, one click opens the list; a disabled Combobox stays closed on a click; focus, Escape, click, then the keys `uni` leave the list filtered to options containing "uni" and the input holding `uni`. Chrome check `combobox-click-replaces` prints `ok`.
- AC-7 (FR-9): test: with the list open and no matches, Enter does not call the form's `onSubmit`.
- AC-8 (FR-7): tests in `reveal-in-scroller.test.ts`: `scrollTopToReveal` returns the item's top for an item above the view, the unchanged position for one inside it, and the item's bottom less the view's height for one below it — verify: `pnpm --filter @ship-it-ui/ui exec vitest run src/utils/reveal-in-scroller.test.ts` passes.
- AC-9 (FR-10, FR-12): tests: the listbox is not a descendant of the Combobox's wrapper or of a scrolling ancestor; it carries `z-popover`; inside `[data-theme="light"]` it carries `data-theme="light"`; in a shadow root it is inside that root. Chrome checks `combobox-in-more-filters` (which also shows the selected option scrolled into view on opening) and `combobox-in-drawer` print `ok`.
- AC-10 (FR-11): tests: inside an open `Drawer`, a press on an option picks it and the drawer is still open; Escape closes the list and leaves the drawer; Tab from the Combobox leaves focus inside the drawer; a `pointerdown` then `mousedown` on an option picks it; inside `MoreFilters` a pick leaves the popover open.
- AC-11 (FR-14): tests: the Combobox's wrapper contains an `svg` inside an `aria-hidden` element. Chrome check `combobox-arrow` prints `ok`.
- AC-18 (FR-14): tests: the Select trigger contains an `svg` and no "▾"; `pnpm --filter @ship-it-ui/ui exec vitest run src/styles/font-size-literals.test.ts` passes. Chrome check `select-arrow` prints `ok`.
- AC-12 (FR-13): test: the content carries `max-h-(--radix-select-content-available-height)`. Chrome check `select-long-list` prints `ok`.
- AC-13 (FR-15): test: the value's wrapper carries `truncate`, `min-w-0` and `text-start`. Chrome check `select-narrow` prints `ok`.
- AC-14 (FR-16): tests: a disabled option cannot be chosen and is `aria-disabled`; a group renders a `group` named by its heading; an empty-valued option inside a group shows its label and submits `''`.
- AC-15 (FR-17): tests: `mousedown` on the box focuses the input and is default-prevented; on a `trailing` button, with another mouse button, or when disabled it is not; a clickable `Card` around an `Input` does not fire on a press on the box. Chrome check `field-press` prints `ok`.
- AC-16 (FR-18): T1's run of `node apps/docs-site/scripts/picker-check.mjs` on the unchanged components exits 1 and prints a `FAIL` line for each of the nine checks; if one passes there, T1's report says which and why.
- AC-17 (FR-19): `pnpm exec changeset status` lists `@ship-it-ui/ui`; `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0 after a docs build.

### Non-functional targets

N/A — no performance, capacity or availability target applies. The contrast and target-size rules that apply are in the acceptance criteria.

### Interfaces and data shapes

- `ComboboxOption` (object form) gains `textValue?: string`. `NormalizedOption` gains `text?: string`, the option's text form: a string option is its own text; an object's is `textValue`, else a string `label`, else its `value` when it has no `label`, else undefined.
- `ComboboxProps` is unchanged. `value`: `''` means nothing selected in controlled use; `undefined` makes the Combobox uncontrolled.
- `SelectOption` becomes `string | { value: string; label: ReactNode; disabled?: boolean }`. New `SelectOptionGroup = { label: ReactNode; options: SelectOption[] }`. `SelectProps['options']` becomes `Array<SelectOption | SelectOptionGroup>`.
- New export `SelectSeparator`. `SelectLabel` changes from Radix's label to a styled wrapper of it with the same props.
- `apps/docs-site/scripts/picker-check.mjs [--only a,b]`: prints `ok <check>` or `FAIL <check> <what it measured>` per check; exits 0 when all it ran passed, else 1.

### Edge cases

| Case                                                             | Expected behaviour                                                            | Covered by                                                               |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| `options` empty, or loading                                      | The list shows the empty state or the loading row as today; Enter is consumed | AC-7, existing loading tests                                             |
| The selected value is not in `options` and was never picked here | No label can be known; the box shows `query`                                  | T2 (documented on the page)                                              |
| An option whose `label` is a node and has no `textValue`         | It has no text form: after a pick the typed text stays, as today              | T2 test                                                                  |
| `value` and `defaultQuery` both given                            | The label shows; the query applies once the user types                        | T2 (documented)                                                          |
| The caller ignores `onValueChange`                               | The box follows the caller's `value`                                          | AC-5                                                                     |
| Two Comboboxes, Escape in one                                    | Only that list closes                                                         | existing test `Escape in one of two Comboboxes closes only its own list` |
| A press on a disabled option or on the list's padding            | Focus stays in the input, nothing is picked, the list stays open              | T4 test                                                                  |
| A Combobox in a shadow root                                      | The list is drawn inside that root, so its ids resolve                        | AC-9                                                                     |
| A `Select` list that fits                                        | Unchanged: no scroll buttons                                                  | T6 (Radix shows them only when it can scroll)                            |
| A group with no options                                          | Renders its heading only                                                      | T8 test                                                                  |
| A disabled text field                                            | A press on the box does nothing                                               | AC-15                                                                    |
| A press with the secondary mouse button on a field's box         | Left to the browser (the context menu)                                        | AC-15                                                                    |
| Concurrent, malformed or permission-denied input                 | Out of scope: no new input surface                                            | —                                                                        |

## Verification

- **Setup:** `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). The Chrome check needs a docs build (`pnpm exec turbo run build --filter=docs-site`) and Google Chrome installed locally.
- **Commands:** build `pnpm build` · test `pnpm test` (`pnpm test:force` uncached) · typecheck `pnpm typecheck` · lint `pnpm lint` · format `pnpm format:check` — root `package.json`.
- **Baseline:** on `5d94809`, `pnpm exec turbo run test --filter=@ship-it-ui/ui` passes: 153 files, 2,830 tests. Typecheck, lint and the docs build were not run for this plan; the release pull request's CI ran them green on the same commit.
- **Final check:** on the execution branch, the executor runs `pnpm test:force`, `pnpm typecheck:force`, `pnpm lint`, `pnpm format:check` and `pnpm build`, then `node apps/docs-site/scripts/picker-check.mjs`, which must print `ok` for all nine checks (SC-1, SC-4 to SC-8, SC-10), and `pnpm exec changeset status`, which must list `@ship-it-ui/ui`; AC-1 to AC-15 show SC-1 to SC-10 and AC-17 shows SC-11. Still to be shown by a person: the same checks in Safari and Firefox, a real finger on a touch device for SC-10, and a screen reader on the Combobox (the label read after Escape, and the options of a list that is no longer next to the input in the page).

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0), except where a card says to change a dependency. Run commands from the repository root; run any command with an unquoted glob or a loop under `bash -c '…'` ([quote-globs-in-plan-verify-commands](../scars/quote-globs-in-plan-verify-commands.md)).
- Tests need built dependencies: `pnpm exec turbo run test --filter=<package>` builds them first. To run one file: `pnpm exec turbo run build --filter=@ship-it-ui/ui^... && pnpm --filter @ship-it-ui/ui exec vitest run <path inside packages/ui>`.
- Tests use vitest with explicit imports, React Testing Library, `userEvent`, and `vitest-axe` where the file already does. Write the new tests first, run them against the unchanged code, and record in your report which fail; then change the code. Find elements by role and name. jsdom loads no Tailwind CSS and has no layout, so a class test asserts the class token itself. A list or dialog drawn in a portal is outside the render container: query it with `screen`, and run axe on `document.body`.
- Lint runs eslint-plugin-react-hooks v7 (`packages/eslint-config/react.js`), where `set-state-in-effect`, `refs` and `set-state-in-render` are errors, in `.tsx` files. To react to a changed prop, keep its previous value in state and compare during render ([derive-during-render-stale-clear](../patterns/derive-during-render-stale-clear.md)); do not read or write a ref during render; see [react-hooks-v7-set-state-in-effect-false-positives](../scars/react-hooks-v7-set-state-in-effect-false-positives.md). A targeted disable with a comment saying why is allowed only for a rule lint actually raises.
- Components: `className` merged with `cn`; semantic token classes only; logical properties (`ps-`, `start-`). Remove or rename no export, prop or prop value; every new prop is optional and has a JSDoc comment (the docs props tables are built from them). Text sizes are type-scale utilities, never `text-[12px]`. The numeric spacing steps 5, 6 and 8 are 22, 28 and 40px here: for a fixed size write a bracket value ([numeric-spacing-steps-are-not-tailwind-defaults](../scars/numeric-spacing-steps-are-not-tailwind-defaults.md)).
- A docs page is `apps/docs-site/app/(docs)/<section>/<name>/page.mdx`; an example is `apps/docs-site/examples/<component>/<name>.tsx` with `'use client'` and a default export, shown with `<LivePreview example="<component>/<name>" />`. After a docs build (`pnpm exec turbo run build --filter=docs-site`), `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0.
- The Chrome check: `node apps/docs-site/scripts/picker-check.mjs --only <check>[,<check>]` on a fresh docs build, with a local Google Chrome. It prints `ok <check>` or `FAIL <check> …` and exits 1 on any failure. Each check is its own module, `apps/docs-site/scripts/picker-checks/<check>.mjs`. A check module that a card lists in its Files was written before the behaviour existed and has never been seen passing: if it fails after your change, decide first whether the component or the check is wrong; correct the check only when what it measures is wrong (a selector, a wait, a name), never by loosening what it requires, and put the diff in your report.
- A changeset is a new file `.changeset/<name>.md` whose first lines are `---`, `'@ship-it-ui/ui': patch`, `---`, then a blank line and plain sentences saying what changed for someone using the component. Start a change in existing behaviour with "Behaviour change:". Name no consumer and no request number.
- The repository is public: name no consumer or product outside it. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- No new dependency except the two T4 names.
- Format what you touch: `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it; do not edit it. A test inside your Files that the card says changes by design is rewritten to the new behaviour, and named in your report.
- Do not edit `docs/agent/MANIFEST.md`, anything under `.private/`, or files outside your card. Stage by path; never `git add -A` or `git add .`; never `git stash` ([git-stash-is-shared-by-every-worktree](../scars/git-stash-is-shared-by-every-worktree.md)).

### T1 — Docs examples and a Chrome check that fails on today's components

- **Depends on:** none
- **Covers:** FR-18, AC-16
- **Files:** `apps/docs-site/scripts/picker-check.mjs` (new), `apps/docs-site/scripts/picker-checks/combobox-shows-value.mjs` (new), `apps/docs-site/scripts/picker-checks/combobox-click-replaces.mjs` (new), `apps/docs-site/scripts/picker-checks/combobox-arrow.mjs` (new), `apps/docs-site/scripts/picker-checks/combobox-in-more-filters.mjs` (new), `apps/docs-site/scripts/picker-checks/combobox-in-drawer.mjs` (new), `apps/docs-site/scripts/picker-checks/select-long-list.mjs` (new), `apps/docs-site/scripts/picker-checks/select-arrow.mjs` (new), `apps/docs-site/scripts/picker-checks/select-narrow.mjs` (new), `apps/docs-site/scripts/picker-checks/field-press.mjs` (new), `apps/docs-site/examples/combobox/preselected.tsx` (new), `apps/docs-site/examples/combobox/in-drawer.tsx` (new), `apps/docs-site/examples/select/long-list.tsx` (new), `apps/docs-site/examples/select/narrow.tsx` (new), `apps/docs-site/examples/filter-bar/combobox-in-more.tsx` (new), `apps/docs-site/app/(docs)/patterns/combobox/page.mdx` (modify), `apps/docs-site/app/(docs)/components/select/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/filter-bar/page.mdx` (modify)
- **Do:** Write five docs examples and one script. Do not change any component: the script is meant to fail now and pass after the later cards.
  - `apps/docs-site/examples/combobox/preselected.tsx`: a `Combobox` with `aria-label="Plan"`, options `Alpha plan`, `Beta plan`, `Gamma plan`, `Delta plan`, `Unit plan` (values `alpha`, `beta`, `gamma`, `delta`, `unit`), `value` held in state starting at `'beta'`, `onValueChange` setting it; under it two buttons, "Choose Gamma" (sets `'gamma'`) and "Clear" (sets `''`), and a line `Value: {JSON.stringify(value)}`. Add a section "A saved choice" with one sentence and the preview to the Combobox page, after its first example.
  - `apps/docs-site/examples/combobox/in-drawer.tsx`: a button "Open drawer with a combobox" that opens a `Drawer` titled "Assign" (`open` and `onOpenChange` from state) holding a `Combobox` with `aria-label="Assignee"` and thirty options, `Person 01` to `Person 30`. Section "In a drawer" on the Combobox page, after "A saved choice".
  - `apps/docs-site/examples/select/long-list.tsx`: a `Select` with `aria-label="Option"` and 100 options, `Option 1` to `Option 100`. Section "A long list" on the Select page.
  - `apps/docs-site/examples/select/narrow.tsx`: a `div` 120px wide holding a `Select` with `aria-label="Owner"`, `className="w-full"`, `defaultValue="long"` and options `{ value: 'long', label: 'Infrastructure and platform operations' }` and `{ value: 'short', label: 'Web' }`. Section "A narrow select" on the Select page.
  - `apps/docs-site/examples/filter-bar/combobox-in-more.tsx`: copy the shape of `apps/docs-site/examples/filter-bar/more-filters.tsx`, with a `Combobox` (`aria-label="Repository"`, twelve options `repo-01` to `repo-12`, its `value` held in state starting at `'repo-12'`) as the only filter inside `MoreFilters`. Section "A Combobox in More filters" on the Filter bar page, placed after the paragraph that starts "Put a `Combobox` in the bar itself"; leave that paragraph as it is (T4 rewrites it).
  - `apps/docs-site/scripts/picker-check.mjs`: a plain ES module run with `node` from the repository root, modelled on `apps/docs-site/scripts/highlight-check.mjs`: `playwright-core` (already a docs-site devDependency) with `chromium.launch({ channel: 'chrome', chromiumSandbox: true })`, serving `apps/docs-site/out` on `127.0.0.1` (reuse `resolveExportPath` exported by `apps/docs-site/scripts/focus-sweep.mjs`), animations switched off with injected CSS, `--only a,b` to run some checks. The runner holds the server, the browser set-up and the reporting, and imports one module per check from `apps/docs-site/scripts/picker-checks/<name>.mjs`; each module exports its `name` and an async `run(page, helpers)` that returns on success and throws an `Error` whose message is what it measured. Keep each check in its own file: the task that later makes a check pass owns that file. Each check opens a fresh page, finds its preview by the accessible names above, prints `ok <name>` or `FAIL <name> <what it measured>`, and a check that throws prints `FAIL <name> (could not run: <reason>)`. Exit 1 if any check it ran failed. The checks:
    - `combobox-shows-value` (`/patterns/combobox`, 1280 by 900): the Plan combobox's value is `Beta plan`; after a click on "Choose Gamma" it is `Gamma plan`; after "Clear" it is empty.
    - `combobox-click-replaces` (same page): click the Plan combobox once while it does not have focus; the listbox is visible and holds all five options; type `uni`; the input's value is `uni` and the only option is `Unit plan`; press Escape; the value is `Beta plan` again.
    - `combobox-arrow` (same page): the combobox's parent element contains an `svg` at least 12px wide.
    - `combobox-in-more-filters` (`/patterns/filter-bar`, viewport 800 by 480): open the More filters button of the new example, click the Repository combobox; the listbox's rectangle is inside the viewport, and `document.elementFromPoint` at the centre of the listbox is inside the listbox (so nothing clips or covers it); the option named by the input's `aria-activedescendant` is `repo-12` and its rectangle is inside the listbox's rectangle (the selected option is scrolled into view on opening); press Home; the option then named by `aria-activedescendant` has a rectangle inside the listbox's rectangle.
    - `combobox-in-drawer` (`/patterns/combobox`, 1280 by 900): click "Open drawer with a combobox", click the Assignee combobox; `document.elementFromPoint` at the centre of the listbox is inside the listbox (it is above the drawer); move the mouse over the listbox and call `page.mouse.wheel(0, 200)`: the listbox's `scrollTop` is greater than 0 (a modal blocks wheel and touch scrolling outside itself unless the layer is registered with it); click the option `Person 12` with the mouse: the combobox's value is `Person 12` and the drawer's dialog is still open.
    - `select-long-list` (`/components/select`, viewport 390 by 844): open the Option select; the `listbox`'s rectangle is inside the viewport; press End; the option `Option 100` has a rectangle inside the viewport.
    - `select-arrow` (same page, 1280 by 900): the first select's trigger contains an `svg` at least 12px wide, and its text does not contain "▾".
    - `select-narrow` (same page): in the Owner trigger, take the innermost element that holds the text "Infrastructure and platform operations": its rectangle is inside the trigger's rectangle, it is no taller than 1.5 times its computed line height, and it or an ancestor inside the trigger has `scrollWidth > clientWidth` (the text is cut, not wrapped). The trigger has a fixed height, so its own height says nothing.
    - `field-press` (`/components/input`, `/components/search-input`, `/components/password-input`): set `document.documentElement.dataset.density = 'touch'`; for every enabled text `input` inside a preview on the Input page and the first one on each of the other two pages, take its parent element's rectangle: it is at least 44px tall; a mouse click 3px inside its top edge at its horizontal centre leaves `document.activeElement` equal to the input; blur it; the same 3px inside its bottom edge; blur it; the same 3px inside its start edge at its vertical centre (the padding, which only the box's own handler covers). For a disabled input, the same three clicks leave `document.activeElement` unchanged. On the password page, with nothing focused, also click the reveal toggle: its `aria-pressed` becomes `true` and the input does not gain focus (the toggle prevents its own `mousedown`, so focus stays where it was, by design).
  - Build the docs and run the script. Every check is expected to fail on the unchanged components. Put the script's output in your report. If a check passes now, the example is not demanding enough or the check measures the wrong thing: fix that, never by loosening what the check requires, and say in your report what you changed.
- **Verify:** `pnpm exec turbo run lint typecheck build --filter=docs-site` → passes; `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` → 0; `bash -c 'node apps/docs-site/scripts/picker-check.mjs; echo "exit $?"'` → one line per check, at least one starting `FAIL`, then `exit 1`
- **Kind:** test · **Size:** M · **Reversibility:** safe

### T2 — Combobox shows its selection and keeps it while the user types

- **Depends on:** T1
- **Covers:** FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-19, AC-1, AC-2, AC-3, AC-4, AC-5, AC-17
- **Files:** `packages/ui/src/patterns/Combobox/Combobox.tsx` (modify), `packages/ui/src/patterns/Combobox/Combobox.test.tsx` (modify), `apps/docs-site/app/(docs)/patterns/combobox/page.mdx` (modify), `apps/docs-site/examples/combobox/in-field-loading.tsx` (modify), `apps/docs-site/scripts/picker-checks/combobox-shows-value.mjs` (modify), `.changeset/combobox-keeps-its-selection.md` (new)
- **Do:** Today the text in the box is `query`, seeded once from `defaultQuery` or `defaultValue` (`packages/ui/src/patterns/Combobox/Combobox.tsx:184`); the first keystroke clears the selection (`:284`); a pick copies the label into `query` (`:228-232`); Escape and blur only close the list (`:234-238`, `:257-261`). Change the model as follows, the same for controlled and uncontrolled use.
  - Text form. `normalize` (`:117-135`) also returns `text?: string`: a string option is its own text; an object option's is its new optional `textValue` (add it to `ComboboxOption` with the JSDoc "The text shown in the box when this option is selected, for an option whose `label` is not a string."), else its `label` when that is a string, else its `value` when it has no `label`, else `undefined`.
  - State. Keep `value` and `query` through `useControllableState` as they are, but seed `query` from `defaultQuery ?? ''` only (delete the `defaultValue` branch of `initialQuery`). Add two pieces of internal state: `searching` (boolean, starts false) and `picked` (`{ value: string; text: string } | null`, starts null).
  - Derived, during render. `selected` is the normalized option whose `value` equals `value`, when `value` is a non-empty string. `selectedText` is `selected?.text`, else `picked.text` when `picked.value === value`, else undefined. `showsSelection` is `selectedText !== undefined && !searching`. The input's `value` attribute is `showsSelection ? selectedText : (query ?? '')`. The list is filtered by `query` only when `showsSelection` is false; when it is true the list holds every option.
  - Typing (`onChange`): `setQuery(text)`, `setSearching(true)`, open the list. Do not clear `value` any more, with one exception: when `text` is `''` and `value` is a non-empty string, call `setValue('')`.
  - A pick (`commit`): `setValue(option.value)`; `setPicked(option.text !== undefined ? { value: option.value, text: option.text } : null)`; `setSearching(false)`; when the option has a text form, `setQuery('')`; close the list. An option with no text form leaves `query` as it is, as today.
  - The end of a search without a pick: Escape (both in `handleKey` and in the `useEscapeWithin` handler at `:208`), the outside press (`:202`) and a blur that leaves the wrapper (`handleBlur`) all call one function that closes the list, sets `searching` to false and, when `selectedText` is defined, calls `setQuery('')`. It never calls `setValue`. With no selection the typed text stays in the box, as the existing test "Home and End move the caret within the typed text" expects.
  - `useControllableState` calls `onChange` only when the value differs, so `setQuery('')` on an already empty query fires nothing.
  - The hidden input for `name` (`:364`) keeps submitting `value`.
  - Rewrite the header comment (`:23-41`) and the JSDoc of `value`, `query`, `onValueChange` and `onQueryChange` to say: the box shows the selected option's label unless the user is typing a search; typing does not change the selection; emptying the box clears it (`onValueChange('')`); Escape, a press outside or leaving the box puts the label back; after a pick `query` is `''`; in controlled use pass `''`, not `undefined`, for "nothing selected".
  - Docs page `apps/docs-site/app/(docs)/patterns/combobox/page.mdx`: rewrite the opening paragraph (lines 8-12) and the section "Selection vs query state" (from line 88) to the same model, including: a `value` whose option is not in `options` and was not picked in this Combobox has no label to show; with both `value` and `defaultQuery`, the label shows first.
  - Example `apps/docs-site/examples/combobox/in-field-loading.tsx` uses `onQueryChange` as its request key (`:20-23`); it now receives `''` after a pick, which asks for the whole list. Read it and adjust only if it shows a wrong state after a pick; say what you found in your report.
  - Changeset `.changeset/combobox-keeps-its-selection.md`: what is fixed (a controlled `value` shows its label and follows it), then four sentences each starting "Behaviour change:" for: typing no longer clears the selection or calls `onValueChange('')`, emptying the box does; after a pick `query` is `''` where it was the label, and `onQueryChange('')` fires when a search ends; Escape, a press outside or leaving the box restores the label; a form submitted while the user types submits the current selection.
  - Tests, written first: a controlled `value="beta"` shows `Beta`; re-rendering with `value="gamma"` shows `Gamma`; with `value=""` the box is empty; an option `{ value: 'x', label: <b>X</b>, textValue: 'Ex' }` selected shows `Ex`; after a pick, re-rendering with `options` that lack the picked option still shows its label; with a selection, typing `ga` then Escape shows the label again and `onValueChange` was not called; the same when focus moves to another element, and after `fireEvent.pointerDown(document.body)`; with nothing selected, typing then Escape keeps the typed text; clearing the box calls `onValueChange('')` once and the box stays empty after blur; a Combobox given `value=""` on every render is empty after a pick while `onValueChange` got the picked value; a Combobox with controlled `query` gets `onQueryChange('')` when a typed search ends in a pick; a named Combobox in a form submits the current selection while text is being typed. Keep every existing test passing; a test that asserts the old model is rewritten by design and named in your report.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/picker-check.mjs --only combobox-shows-value` → `ok combobox-shows-value`, exit 0
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T3 — Combobox opens on a click, selects its label, and keeps the highlighted option in view

- **Depends on:** T2
- **Covers:** FR-7, FR-8, FR-9, FR-19, AC-6, AC-7, AC-8
- **Files:** `packages/ui/src/patterns/Combobox/Combobox.tsx` (modify), `packages/ui/src/patterns/Combobox/Combobox.test.tsx` (modify), `packages/ui/src/utils/reveal-in-scroller.ts` (new), `packages/ui/src/utils/reveal-in-scroller.test.ts` (new), `apps/docs-site/app/(docs)/patterns/combobox/page.mdx` (modify), `apps/docs-site/scripts/picker-checks/combobox-click-replaces.mjs` (modify), `.changeset/combobox-opens-on-click.md` (new)
- **Do:** After T2 the Combobox has, in `packages/ui/src/patterns/Combobox/Combobox.tsx`, a derived boolean `showsSelection` (the box is showing the selected option's label, not a search) and the list holds every option while it is true. Build four things on that.
  - A click opens the list. Today only focus, typing and the arrow keys open it, so after a pick or Escape (both leave focus in the box) a click does nothing. Add `onClick` to the input: when not `disabled` and the list is closed, open it. A click never closes the list.
  - A click selects the label. In the same handler, when `showsSelection` is true and the input's `selectionStart === selectionEnd`, call `select()` on the input, so the next typed character replaces the label instead of landing inside it. Do it in `onClick`, not in `onFocus`: a browser places the caret after the focus event of a mouse press, which would undo it. A selection the user dragged is left alone.
  - The selected option is highlighted when the list opens. Route every way of opening (focus, click, typing, ArrowDown and ArrowUp on a closed list at `:244-248`) through one function. When `showsSelection` is true, it sets the cursor to the index of the selected option in the list, if it is there; otherwise it keeps today's rule (ArrowDown the first option, ArrowUp the last, else the first).
  - The highlighted option stays in view. Nothing scrolls the list today, so a highlight below the 220px fold cannot be seen. Add `packages/ui/src/utils/reveal-in-scroller.ts` exporting `scrollTopToReveal(scrollTop: number, viewHeight: number, itemTop: number, itemHeight: number): number`: it returns `itemTop` when the item starts above the view, `itemTop + itemHeight - viewHeight` when it ends below it, else `scrollTop`. Do not export it from the package's index. In the Combobox, in an effect that runs when the cursor or the open state changes, take the active option as the list element's child at the cursor's index (not `document.getElementById`, which finds nothing inside a shadow root) and set the list's `scrollTop` from that function, using the option's `offsetTop` and `offsetHeight` and the list's `clientHeight`. `offsetTop` is measured from the nearest positioned ancestor, so the list must be positioned: it is `absolute` today; keep a comment saying it must stay positioned ([offsetleft-is-measured-from-the-offsetparent](../scars/offsetleft-is-measured-from-the-offsetparent.md)). Do not use `scrollIntoView` ([scrollintoview-block-nearest-drags-window](../scars/scrollintoview-block-nearest-drags-window.md)).
  - Enter with the list open never submits. `useKeyboardList` returns early when the list is empty (`packages/ui/src/hooks/useKeyboardList.ts:55`), so Enter with no matches reaches the browser and submits an enclosing form while the box shows text that is not the selection. In `handleKey`, when the list is open and the key is Enter, call `event.preventDefault()` before handing the key on. Do not change `useKeyboardList`. Enter on a closed list still submits the form, as the existing test expects.
  - Docs page: in the keyboard section (around line 107) add that a click opens the list and selects the label, and that Enter with the list open never submits a form.
  - Changeset `.changeset/combobox-opens-on-click.md`: a click on the box opens a closed list and selects the shown label; with a selection shown, the list opens on every option with the selected one highlighted and scrolled into view; "Behaviour change:" Enter with the list open and nothing to choose no longer submits an enclosing form.
  - Tests, written first: after choosing an option by click, one more click on the input shows the listbox with every option and `aria-activedescendant` naming the chosen one; after Escape, one click opens the list; a disabled Combobox stays closed on a click; with a selection: focus the input, press Escape, click it, and the input's `selectionStart` is 0 and `selectionEnd` is the label's length; then `user.keyboard('uni')` leaves the input holding `uni` and only options containing "uni" in the list (if jsdom appends instead of replacing, keep the selection-range assertion, say so in your report, and rely on the Chrome check for the replacement); with the list open and no matches, Enter inside a `<form onSubmit>` does not call `onSubmit`; `scrollTopToReveal` for an item above, inside and below the view.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/picker-check.mjs --only combobox-shows-value,combobox-click-replaces` → `ok` for both, exit 0
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T4 — Combobox draws its list in a layer of its own

- **Depends on:** T3
- **Covers:** FR-10, FR-11, FR-12, FR-19, AC-9, AC-10
- **Files:** `packages/ui/src/patterns/Combobox/Combobox.tsx` (modify), `packages/ui/src/patterns/Combobox/Combobox.test.tsx` (modify), `packages/ui/package.json` (modify), `pnpm-lock.yaml` (modify), `packages/ui/src/patterns/FilterBar/MoreFilters.tsx` (modify), `packages/ui/src/patterns/FilterBar/MoreFilters.test.tsx` (modify), `apps/docs-site/app/(docs)/patterns/filter-bar/page.mdx` (modify), `apps/docs-site/app/(docs)/patterns/combobox/page.mdx` (modify), `apps/docs-site/scripts/picker-checks/combobox-in-more-filters.mjs` (modify), `apps/docs-site/scripts/picker-checks/combobox-in-drawer.mjs` (modify), `.changeset/combobox-list-layer.md` (new)
- **Do:** The list is a `ul` inside the Combobox's wrapper, `z-dropdown absolute top-full right-0 left-0 mt-1 max-h-[220px] overflow-auto` (`packages/ui/src/patterns/Combobox/Combobox.tsx`, the `ul role="listbox"`). A scrolling ancestor clips it (the "more filters" popover, a drawer body), it can end below the window, and `z-dropdown` (1000) is under `z-modal` (1300). Draw it in a positioned layer instead.
  - Dependency. Add `"@radix-ui/react-popper": "^1.4.3"` to `dependencies` in `packages/ui/package.json`, in alphabetical order, and run `pnpm install` (not `--frozen-lockfile`, this once). It is already installed for Radix Popover and Select, so the lock file gains only the importer entry. `pnpm why @radix-ui/react-popper --filter @ship-it-ui/ui` must show one version, 1.4.3. Do not use `@radix-ui/react-popover` for this: its layer dismisses on every Escape that reaches `document`, its focus scope pauses a modal's focus trap while the list is open, and its content is a `role="dialog"`.
  - Scrolling under a modal. A Radix dialog or drawer blocks wheel and touch scrolling everywhere but its own content and the elements registered with it as focus-scope branches (`node_modules/@radix-ui/react-dialog/dist/index.mjs:147`). A list in a portal is neither, so inside a `Drawer` it could not be scrolled by wheel or finger. Also add `"@radix-ui/react-focus-scope": "^1.3.4"` to `dependencies` (one copy is installed, the version Radix Dialog pins; `pnpm why @radix-ui/react-focus-scope --filter @ship-it-ui/ui` must show one version), keep the layer element in state through a callback ref, and call `useFocusScopeBranch(layerElement)`, imported from `@radix-ui/react-focus-scope`, in the Combobox. Outside a dialog the hook finds no registry and does nothing. Use only that hook from the package; do not render a `FocusScope` ([two-copies-of-radix-focus-internals-loop-forever](../scars/two-copies-of-radix-focus-internals-loop-forever.md)).
  - Structure. `import * as Popper from '@radix-ui/react-popper'`. Wrap what the Combobox returns in `Popper.Root`; make the wrapper `div` the anchor with `Popper.Anchor asChild`; when the list is open and a portal container is known, render, through `createPortal` from `react-dom` into that container, a `Popper.Content` with `side="bottom"`, `align="start"`, `sideOffset={4}`, `collisionPadding={8}` (collision avoidance stays on, so it flips above the box when there is no room below), holding the `ul`. Give the `Popper.Content` element the class `z-popover` (Radix copies its computed `z-index` to its positioning wrapper) and the inline style `pointerEvents: 'auto'`: a modal sets `pointer-events: none` on `body`, and an inline style, unlike a class, also holds in jsdom, where user-event refuses to click an element that inherits `none`. The `ul` keeps its border, background, padding and `overflow-auto`, and gets `relative w-[var(--radix-popper-anchor-width)] max-h-[min(220px,var(--radix-popper-available-height,220px))]` in place of `absolute top-full right-0 left-0 mt-1 max-h-[220px]`. It must stay positioned (`relative`): the effect that keeps the highlighted option in view reads `offsetTop` from it. Radix sets the available-height variable only after it has placed the layer; the `220px` fallback keeps the list capped until then, and `Popper.Content` takes an `onPlaced` callback: use it to run that keep-in-view scrolling once more, or a list opened on a selection far down would be measured before it could scroll.
  - The portal container and the scope, both read in the function that opens the list (never during render): the wrapper's `getRootNode()` when that is a `ShadowRoot`, else `document.body`; and the values of the nearest ancestors' `data-theme` and `data-density` (`wrapper.closest('[data-theme]')`, likewise density). Keep them in state and put the two attributes on the `Popper.Content` element when they have a value, so a list opened from a themed region is drawn in that theme.
  - Focus never leaves the input. Options keep choosing on `mousedown` with the default prevented. Also prevent the default of `mousedown` on the whole `ul`, so a press on a disabled option or on the padding does not move focus. The blur handler treats a `relatedTarget` inside the list as inside.
  - A press outside. Remove `useOutsideClick` from the Combobox (leave the hook itself alone) and attach, while the list is open, a `pointerdown` listener on `document` that ends the search (the function T2 added) unless the event's `composedPath()` includes the wrapper or the list. A touch press on an option fires `pointerdown` before `mousedown`; without this the list would close before the option could be chosen.
  - Escape keeps going through `useEscapeWithin` on the wrapper; add a second call for the list element, or widen the check, so Escape is handled the same if the list ever holds the event's target. Do not add any other Escape listener.
  - `aria-controls`, the listbox id and `aria-activedescendant` stay as they are; they resolve in the same document, or the same shadow root.
  - `MoreFilters`: its JSDoc (`packages/ui/src/patterns/FilterBar/MoreFilters.tsx:25-27`) and the Filter bar docs page (the paragraph starting "Put a `Combobox` in the bar itself") say a Combobox must not go inside. Replace both with: a `Combobox`, a `Select` and a `DatePicker` all work inside, because each draws its list above the page. Do not change the component's code.
  - Combobox docs page: one short section "Where the list is drawn": at the end of `body`, placed under the box or above it; it takes the theme and density of the nearest `data-theme` and `data-density` around the box when it opens; styles that reached the list through an ancestor selector no longer do.
  - Changeset `.changeset/combobox-list-layer.md`: the list is drawn in a layer above the page, so a scrolling popover, drawer or dialog no longer cuts it off, it opens above the box when there is no room below, and it shows above a dialog; a Combobox now works inside `MoreFilters`. "Behaviour change:" the list is no longer a descendant of the Combobox's wrapper.
  - Tests. Existing tests that look for the list through a query bound to the render container, and `axe(container)` calls that should cover the open list, move to `screen` and `document.body`; name each in your report. The test "in a shadow root" must find the list inside the shadow root. New tests, written first: the listbox is not contained by the wrapper; its layer element has the class `z-popover` and the inline style `pointer-events: auto`; rendered inside `<div data-theme="light" data-density="touch">` the layer element has both attributes; inside an open `Drawer` (import from `../../components/Dialog`): a press on an option (`fireEvent.pointerDown` then `user.click`) chooses it and the drawer's dialog is still in the document; Escape with the list open closes the list and leaves the drawer; with the list open, `user.tab()` leaves `document.activeElement` inside the drawer's dialog; `fireEvent.mouseDown` on a disabled option is default-prevented and the list stays open. In `MoreFilters.test.tsx`: a Combobox inside an open `MoreFilters` can be opened, an option chosen, and the popover is still open.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm why @radix-ui/react-popper --filter @ship-it-ui/ui` → one version, 1.4.3; `pnpm why @radix-ui/react-focus-scope --filter @ship-it-ui/ui` → one version, 1.3.4; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/picker-check.mjs --only combobox-shows-value,combobox-click-replaces,combobox-in-more-filters,combobox-in-drawer` → `ok` for all four, exit 0
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T5 — Combobox shows an arrow

- **Depends on:** T4
- **Covers:** FR-14, FR-19, AC-11
- **Files:** `packages/ui/src/patterns/Combobox/Combobox.tsx` (modify), `packages/ui/src/patterns/Combobox/Combobox.test.tsx` (modify), `apps/docs-site/scripts/picker-checks/combobox-arrow.mjs` (modify), `.changeset/combobox-arrow.md` (new)
- **Do:** A Combobox draws no arrow, so it reads as a plain text field. Inside its wrapper `div` (which is `relative`), after the input, add `<span aria-hidden className="text-text-dim pointer-events-none absolute end-3 top-1/2 inline-flex -translate-y-1/2"><IconGlyph name="caretDown" size={12} /></span>`, with `import { IconGlyph } from '@ship-it-ui/icons'` (already a peer dependency; `packages/ui/src/components/Dialog/Dialog.tsx:4` imports it the same way). The span ignores the pointer, so a press on the arrow reaches the input and opens the list. Give the input `pe-[32px]` in place of the end half of `px-3` (write `ps-3 pe-[32px]`), so text does not run under the arrow. Changeset `.changeset/combobox-arrow.md`: "Behaviour change:" a Combobox shows a down arrow at its end edge and its text has more end padding. Tests, written first: the wrapper contains an `svg` inside an `aria-hidden` element; the input has the class `pe-[32px]`; axe still passes.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/picker-check.mjs --only combobox-arrow,combobox-click-replaces` → `ok` for both, exit 0
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T6 — A Select list stays inside the window and scrolls

- **Depends on:** T1
- **Covers:** FR-13, FR-19, AC-12
- **Files:** `packages/ui/src/components/Select/Select.tsx` (modify), `packages/ui/src/components/Select/Select.test.tsx` (modify), `apps/docs-site/scripts/picker-checks/select-long-list.mjs` (modify), `.changeset/select-list-scrolls.md` (new)
- **Do:** `SelectContent` (`packages/ui/src/components/Select/Select.tsx:84-107`) sets no maximum height, so a list of many options is taller than the window and cannot be scrolled. Radix already lays the content out as a flex column, scrolls its viewport and exposes the space available as `--radix-select-content-available-height`. Add `max-h-(--radix-select-content-available-height)` to the content's classes. Radix hides the viewport's scrollbar, so also render `<RadixSelect.ScrollUpButton>` before `<RadixSelect.Viewport>` and `<RadixSelect.ScrollDownButton>` after it, each with `className="text-text-dim flex h-[20px] cursor-default items-center justify-center"` and holding `<IconGlyph name="caretUp" size={12} />` or `caretDown` (`import { IconGlyph } from '@ship-it-ui/icons'`). Radix renders each button only while the list can scroll that way, so a list that fits looks as it does today. Changeset `.changeset/select-list-scrolls.md`: a `Select` list taller than the space available now stays inside the window and scrolls, with an arrow at an end that has more options. Tests, written first: with the list open, the element with `role="listbox"` has the class `max-h-(--radix-select-content-available-height)`; the existing tests pass unchanged.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/picker-check.mjs --only select-long-list` → `ok select-long-list`, exit 0
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T7 — Select draws its arrow with the icon set and keeps a long value on one line

- **Depends on:** T6
- **Covers:** FR-14, FR-15, FR-19, AC-13, AC-18
- **Files:** `packages/ui/src/components/Select/Select.tsx` (modify), `packages/ui/src/components/Select/Select.test.tsx` (modify), `packages/ui/src/styles/font-size-literals.test.ts` (modify), `apps/docs-site/scripts/picker-checks/select-arrow.mjs` (modify), `apps/docs-site/scripts/picker-checks/select-narrow.mjs` (modify), `.changeset/select-arrow-and-one-line-value.md` (new)
- **Do:** Two faults in `packages/ui/src/components/Select/Select.tsx`.
  - The arrow is the text character "▾" at 11px (`:77`), a few pixels wide in most fonts. Replace that line with `<RadixSelect.Icon className="text-text-dim inline-flex shrink-0"><IconGlyph name="caretDown" size={12} /></RadixSelect.Icon>`. The font-size guard `packages/ui/src/styles/font-size-literals.test.ts` allow-lists `text-[11px]` for this file (`:41`) and fails on an entry that is no longer used: remove that entry.
  - A long value wraps over two lines in a narrow trigger. Radix's `SelectValue` discards `className`, so in the convenience `Select` function wrap `<SelectValue placeholder={placeholder} />` in `<span className="min-w-0 flex-1 truncate text-start">`, and pass `className={cn('min-w-0', className)}` to `SelectTrigger`. Do not wrap the children inside `SelectTrigger` itself: callers who compose the parts lay out their own children.
  - Changeset `.changeset/select-arrow-and-one-line-value.md`: "Behaviour change:" the arrow is an icon; a value too long for the trigger is cut with an ellipsis and no longer wraps; a `Select` in a row that cannot wrap can now shrink where it used to overflow.
  - Tests, written first: the trigger contains an `svg` and its text content does not include "▾"; the value's wrapper `span` has the classes `truncate`, `min-w-0` and `text-start`; the trigger has `min-w-0`. If an existing test asserts the character, rewrite it by design and name it.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/picker-check.mjs --only select-arrow,select-narrow,select-long-list` → `ok` for all three, exit 0
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T8 — Select options can be disabled and grouped

- **Depends on:** T7
- **Covers:** FR-16, FR-19, AC-14
- **Files:** `packages/ui/src/components/Select/Select.tsx` (modify), `packages/ui/src/components/Select/Select.test.tsx` (modify), `packages/ui/src/components/Select/index.ts` (modify), `apps/docs-site/examples/select/groups.tsx` (new), `apps/docs-site/app/(docs)/components/select/page.mdx` (modify), `.changeset/select-disabled-options-and-groups.md` (new)
- **Do:** The convenience `Select` takes `options: SelectOption[]`, where `SelectOption` is `string | { value: string; label: ReactNode }` (`packages/ui/src/components/Select/Select.tsx:142`). `SelectItem` already styles a disabled item, but the simple form cannot ask for one, and it cannot group.
  - Types: `SelectOption` gains `disabled?: boolean` on its object form. Add and export `interface SelectOptionGroup { label: ReactNode; options: SelectOption[] }`. `SelectProps['options']` becomes `Array<SelectOption | SelectOptionGroup>`; rewrite its JSDoc to cover both. An entry is a group when it is an object with an `options` key.
  - Rendering: an option renders `<SelectItem disabled={…}>` as now; a group renders `<SelectGroup>` holding a `<SelectLabel>` with the group's `label` and then its options' items. Keys: an option's `value`; a group's index.
  - The empty-valued option. `hasEmptyOption` (`:233`) and the stand-in `EMPTY_OPTION_VALUE` (`:184`) let one option have the value `''`; both must see options inside groups, so flatten the groups before the check and apply the same stand-in to an item inside a group ([radix-select-needs-an-undefined-value-to-submit-blank](../scars/radix-select-needs-an-undefined-value-to-submit-blank.md)).
  - `SelectLabel` is exported today as Radix's bare label, with no styles. Make it a `forwardRef` wrapper of `RadixSelect.Label` with the same props and the classes `text-text-dim text-caption px-2 py-[6px]`, merged with `className`. Add and export `SelectSeparator`, a wrapper of `RadixSelect.Separator` with `bg-border -mx-1 my-1 h-px`; the component's JSDoc already tells callers to compose "separators" and none was exported. Export both, and the group type, from `packages/ui/src/components/Select/index.ts`.
  - Docs: `apps/docs-site/examples/select/groups.tsx` (two groups, one disabled option) and a section "Disabled options and groups" on the Select page before "Props".
  - Changeset `.changeset/select-disabled-options-and-groups.md`: `options` takes `disabled` on an option and `{ label, options }` groups; `SelectSeparator` is exported; "Behaviour change:" `SelectLabel` now has default text and padding classes.
  - Tests, written first: a disabled option is `aria-disabled`/`data-disabled` and choosing it does not call `onValueChange`; a group renders an element with `role="group"` named by its heading; an option with `value: ''` inside a group shows its label in the trigger when the value is `''` and a named Select submits `''` for it; a group with no options renders its heading; options given as plain strings and plain objects behave as before.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` → 0; `grep -c 'Disabled options and groups' apps/docs-site/out/components/select/index.html` → 1 or more
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T9 — A press anywhere in a text field's box reaches the input

- **Depends on:** T1
- **Covers:** FR-17, FR-19, AC-15
- **Files:** `packages/ui/src/components/Input/Input.tsx` (modify), `packages/ui/src/components/Input/Input.test.tsx` (modify), `packages/ui/src/components/Input/SearchInput.tsx` (modify), `packages/ui/src/components/Input/SearchInput.test.tsx` (modify), `packages/ui/src/components/Input/PasswordInput.test.tsx` (modify), `apps/docs-site/scripts/picker-checks/field-press.mjs` (modify), `.changeset/text-field-box-takes-the-press.md` (new)
- **Do:** `Input` draws a wrapper `div` at the field height (`flex items-center h-[var(--field-h-…)]`, `packages/ui/src/components/Input/Input.tsx:86`) with the `input` inside as `min-w-0 flex-1`. The box is 44 to 52px tall under touch density, the `input` about 24px, and a press on the rest of the box does nothing. `SearchInput` (`packages/ui/src/components/Input/SearchInput.tsx:67`) is built the same way. `PasswordInput` renders `Input`, so it needs no change of its own.
  - Add `self-stretch` to the `input`'s classes in both files, so it fills the box's height; the text stays centred in it.
  - Stretching alone leaves the box's 1px border and side padding, and an icon, outside the input: a small `Input` and a `SearchInput` would reach 42px inside a 44px box. So the box also takes the press. On the wrapper add `onMouseDown`: return when `event.button !== 0`, when the field is disabled, when `event.target` is the `input` itself, or when `clickStartedOnInteractive(event, event.currentTarget, input)` is true (import it from `../../utils/interactive-target`; it is true for a press that started on another control inside the box, such as a `trailing` button or the password reveal toggle). Otherwise call `event.preventDefault()`, so a focused input does not blur, and focus the input. Find the input with `event.currentTarget.querySelector('input')`; do not add a second ref. In `SearchInput` the disabled state arrives in `props.disabled`.
  - Mark the wrapper `data-interactive=""` in both files. A clickable `Card`, record or table row around a field uses that attribute to leave the press alone ([a-clickable-container-marks-itself-interactive](../patterns/a-clickable-container-marks-itself-interactive.md)); without it one press would focus the field and also fire the card.
  - Changeset `.changeset/text-field-box-takes-the-press.md`: a press anywhere in the box of `Input`, `SearchInput` or `PasswordInput` puts focus in the input, so under touch density the whole box is the tap target. "Behaviour change:" a press on the box's padding or icon now moves focus to the input, and a clickable card or row around a field no longer also acts on that press.
  - Tests, written first, in `Input.test.tsx` and mirrored for `SearchInput`: `fireEvent.mouseDown(wrapper)` returns `false` (the default was prevented) and the input has focus; with `{ button: 2 }` it returns `true` and focus does not move; on a `trailing` `<button>` it returns `true`; on a disabled field it returns `true`; the `input` has the class `self-stretch`; the wrapper has the attribute `data-interactive`; an `Input` inside `<Card onClick={spy}>` (import `Card` from `../Card`): `user.click` on the wrapper does not call `spy`. In `PasswordInput.test.tsx`: with nothing focused, a click on the reveal toggle flips its `aria-pressed` and the input does not gain focus (the toggle prevents its own `mousedown`, so focus stays where it was; the existing test for a focused input stays as it is).
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui` → passes; `pnpm exec turbo run build --filter=docs-site && node apps/docs-site/scripts/picker-check.mjs --only field-press` → `ok field-press`, exit 0
- **Kind:** code · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: Docs examples and a Chrome check that fails on today's components"]
  T2["T2: Combobox shows its selection and keeps it while the user types"]
  T3["T3: Combobox opens on a click, selects its label, and keeps the highlighted option in view"]
  T4["T4: Combobox draws its list in a layer of its own"]
  T5["T5: Combobox shows an arrow"]
  T6["T6: A Select list stays inside the window and scrolls"]
  T7["T7: Select draws its arrow with the icon set and keeps a long value on one line"]
  T8["T8: Select options can be disabled and grouped"]
  T9["T9: A press anywhere in a text field's box reaches the input"]
  T1 --> T2
  T2 --> T3
  T3 --> T4
  T4 --> T5
  T1 --> T6
  T6 --> T7
  T7 --> T8
  T1 --> T9
```

- Wave 1: T1
- Wave 2: T2, T6, T9 (can run in parallel)
- Wave 3: T3, T7 (can run in parallel)
- Wave 4: T4, T8 (can run in parallel)
- Wave 5: T5
- Critical path: T1 → T2 → T3 → T4 → T5

## Open questions

- OQ-1 (non-blocking): should `Combobox` also report when its list opens and closes (`onOpenChange`)? The consumer suggested it; the new model removes the case it was for. — default if unanswered: no.
- OQ-2 (non-blocking): should the arrow of `Combobox` be a button that opens the list, as in the WAI-ARIA examples, and not a decoration? — default if unanswered: decoration; a press on it reaches the input and opens the list.

## Audit

Light review, 2026-12-29: one cold-read reviewer (an independent agent given the plan file and the repository, read-only), after a design challenge by another before the cards were written. The full review named when this work was scoped was not run; the maintainer was told so and approved the plan on 2026-12-29 without asking for it. The planner checked each finding against the code before acting on it; nothing was verified by a second agent.

- Blocker, fixed in T1 and T4: a list in a portal cannot be scrolled by wheel or touch inside a `Drawer` or `Dialog`, because Radix blocks scrolling outside the dialog's content and its focus-scope branches (`node_modules/@radix-ui/react-dialog/dist/index.mjs:147`), and no check opened a modal. T4 registers the layer with `useFocusScopeBranch`; T1 adds the example and the check `combobox-in-drawer`.
- Blocker, fixed in T1 and T9: the check `field-press` could never pass. It expected the password reveal toggle to take focus, which it refuses by design (`packages/ui/src/components/Input/PasswordInput.tsx:42`), and it clicked a disabled field. Both expectations are corrected, and a click in the start padding was added so the box's own handler is exercised.
- Major, fixed in T4: the list's height cap read a variable Radix sets only after placing the layer, so the selected option was not scrolled into view on opening. A fallback value and a second scroll from `onPlaced` were added; T1's example now opens on its last option.
- Major, fixed in T4: `pointer-events-auto` as a class does nothing in jsdom, so the test inside a `Drawer` would have thrown. It is now an inline style.
- Major, fixed in T1: the check `select-narrow` passed on today's code (the trigger's height is fixed). It now measures the value's own element.
- Minor, fixed: T3 finds the active option through the list's children, not by id; AC-17 is covered by T2 and the Final check.
- From the review of the plan built after this one, applied here too: the Chrome check is one module per check, owned by the card that must turn it green, so a fault in a check written before the behaviour existed can be corrected where it is found; and two criteria that spanned two cards were split (AC-8 trimmed, AC-18 added).
- Checked and found true by the reviewer: Popper's z-index copy and variables, `clickStartedOnInteractive` on a `data-interactive` container, `useControllableState`, the examples registry being generated, every cited line, and the wave collisions.
- Not covered: Safari, Firefox, a touch device and a screen reader.

## Status

Approved by the maintainer on 2026-12-29 ("Okay yeah go ahead"), after the revision that followed the cold-read review (see Audit). All the plans for this list of requests land on one branch, `consumer-requests-2026-12`, and are published together in one release (the maintainer, 2026-12-29: "we want one release for all the work"). Build this plan on that branch. Design challenged once before the cards were written; the challenge changed the list layer from Radix Popover to Radix Popper with a portal, moved the text selection from focus to click, and added the remembered label, the consumed Enter and the scrolling of the highlighted option.

2026-12-29, built on `consumer-requests-2026-12`, `7e4d6c4` to `023de4e`. Still to be shown, by a person: the Chrome checks repeated in Safari and Firefox; a real finger on a touch device (SC-10, and on an iPhone whether a tap on a blank part of the page settles typed text); a screen reader on the Combobox.

2026-12-29, plan correction, decided by the maintainer: "I would like to ensure that what is written is indeed what is submitted". This replaces the part of FR-4, FR-5, AC-3 and the edge-case table that let typed text stay in the box unpicked, and V-4.

- When the user leaves the box, presses outside it or submits its form, typed text that is the label of exactly one enabled option, ignoring case and outer spaces, picks that option. Any other typed text is removed. Escape removes it and never picks.
- A selection with no text form shows its raw `value`.
- Known limits, on the docs page: `form.submit()` fires no event; `requestSubmit()` in a React effect is too early; a `value` applied late is not waited for; a form that submits on every change event cannot be searched in. Known limit, not on the page and found by reading only: a box that starts with an unpicked `query`, is moved into a shadow root after it mounted and never had its list opened there submits the old value.

Tasks, all done: T1 `7e4d6c4`; T2 `b7d3e20`; T3 `24ebc06`; T4 `f056f83` and `914792e`; T5 `84cf935`; T6 `097997d`; T7 `4b9e3fc`; T8 `26226c4`; T9 `dddfb9f`. Fixes after review: `a6ea605`, `c65fc57`, `78aae96`, `023de4e`.

- Checks on `0e9a3f6`, uncached: build, test, typecheck and lint of every package pass (`@ship-it-ui/ui`: 156 files, 3,124 tests; the baseline was 153 and 2,830); `picker-check.mjs` prints `ok` for its ten checks; `changeset status` lists only patches. `format:check` names one file, which is untracked and private.
- Success criteria: SC-1 to SC-9 and SC-11 are met. SC-10 is met with a mouse in Chrome.
- Deviations. T4: the list copies `data-theme`, `data-density` and `dir` only from a region that does not hold the portal container, so a value set on the page's root still reaches it by inheritance; the `ul` has `tabIndex={-1}`, so Chrome does not make the scrolling list a Tab stop. T7: the check `select-narrow` was corrected to measure the visible part of the label. A tenth check, `combobox-submits-what-it-shows`, was added for the maintainer's rule. On a pick `onQueryChange` now fires before `onValueChange`.
- Review: four rounds by independent reviewers, more than the usual two because the maintainer's rule changed the design after the first. The last found nothing that blocks. `023de4e`, which closes its smaller findings, was read and tested by the executor and not reviewed again; its two new cases are covered in jsdom, not in Chrome.
- Left open: Enter that confirms IME text also picks an option; a Combobox disabled while its list is open can still pick; the highlight stays on the first option when options arrive late; a disabled named Combobox still submits its value; the Foundations layout page says the list uses `z-dropdown` where it uses `z-popover`.

- 2026-12-29, the five items left open are closed: the four Combobox faults in `6277af4` (a disabled named Combobox now submits nothing, which existing apps will notice), the layout page in `d84c2c0`. Input methods were tried with simulated keys only. A list open in a `fieldset` that becomes disabled stays drawn until the next press, which picks nothing.

## Related

- [overlays-that-return-focus-and-fit-the-window](overlays-that-return-focus-and-fit-the-window.md) — built after this one, on the same branch
- [prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md) — why nothing is renamed
- [consumer-requests-of-december-2026-what-was-declined-or-chan](../decisions/consumer-requests-of-december-2026-what-was-declined-or-chan.md) — what was declined from the same list of requests
- [filters-and-record-displays](filters-and-record-displays.md) — its open question on drawing the Combobox list in a portal defaulted to no; this plan answers yes
- [component-behaviour-additions](component-behaviour-additions.md) and [accessibility-defect-fixes](accessibility-defect-fixes.md) — earlier Combobox and Select work
- [radix-dialog-takes-escape-before-a-controls-own-handler](../scars/radix-dialog-takes-escape-before-a-controls-own-handler.md) — why Escape goes through `useEscapeWithin`
- [two-copies-of-radix-focus-internals-loop-forever](../scars/two-copies-of-radix-focus-internals-loop-forever.md) — why the list layer brings in no second focus scope

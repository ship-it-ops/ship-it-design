---
type: plan
status: completed
approval: approved
created: 2026-12-30
updated: 2026-12-30
summary: Checkbox, Switch and Dropzone take the label, hint, error and required mark of the Field around them; Dropzone drops only the files its accept and multiple allow; DatePicker submits the day it shows, such as 2026-04-15; inputClassName on Input; useEscapeWithin is exported.
author: claude-opus-5-6
tags: [forms, field, checkbox, switch, dropzone, date-picker, input]
importance: standard
plan_format: 2
base: consumer-requests-2026-12@61df708
---

# Plan: Form controls in a Field, and calendar dates

## Summary

`Checkbox`, `Switch` and `Dropzone` ignore the `Field` they stand in, `Dropzone` hands over files its own `accept` refuses, and `DatePicker` submits a UTC time that can be the day before the one it shows. This plan fixes the three, adds `inputClassName` to `Input`, and exports `useEscapeWithin`. The biggest risk is a `Field` that already holds several toggles: if each took the field's id, pressing the words of the second would toggle the first. A toggle that has a name of its own therefore keeps an id of its own. Everything was prototyped and the whole `ui` suite passed with it (F-9). Done when the tests named in the acceptance criteria pass, each having failed first.

## Context

- **Problem:** in a `Field`, a `Checkbox` or `Switch` has no description and no invalid state, the field's label names nothing, and a warning is logged. A `Dropzone` with `accept=".pdf" multiple={false}` passes on `a.exe` and `b.png`. A `DatePicker` with `name` that shows 15 April submits `2026-04-14T20:00:00.000Z` in Dubai. The font of an `Input`'s value cannot be changed.
- **Why now:** a branded consumer is moving its forms onto the package and works around these in its own code until the release holds this.
- **Request:** the maintainer asked for the remaining plans of the programme to be written and shown together before anything is built.

## Success criteria

- SC-1: A `Checkbox` or `Switch` that is a plain child of a `Field` is named by the field's label, described by its hint and error, and marked invalid and required by it. (stated)
- SC-2: `Dropzone` passes only dropped files that `accept` allows, and one file when `multiple` is false. (stated)
- SC-3: `Dropzone` takes the same from a `Field` as in SC-1. (stated)
- SC-4: `DatePicker` with `name` submits the day it shows, in every time zone. (stated)
- SC-5: A caller can set the font of the value of an `Input`. (stated)
- SC-6: An application can import `useEscapeWithin`. (stated)
- SC-7: A `Field` that holds several toggles today keeps working: pressing the words of a toggle changes that toggle. (inferred)

## Non-goals

- `FieldBoundary` stays private: giving the inner control its own `id` does the same.
- The search hint keeps its default (see Approach). `Input` keeps showing its `icon` to assistive technology (see Approach).
- A `CheckboxField`, `SwitchField` or `CheckboxGroup`. Nobody has asked.
- Binding a single `Radio`, `Slider`, `Rating`, `OTP`, `SwatchGroup` or `InlineEdit`.
- Filtering what the browser's own file picker returns. The person can choose "all files" there on purpose, and the browser knows file types that the page does not.
- `name` on `DateRangePicker`. It has none and submits nothing, so it does not have the date fault (F-7).
- Size limits, upload state or a list of files in `Dropzone`. `FileChip` beside it shows what was chosen.

## Constraints

- No export, prop or prop value is renamed or removed ([prop-names-keep-working-until-1-0](../decisions/prop-names-keep-working-until-1-0.md)); every new prop is optional.
- `Dropzone`'s `id`, `ref`, `className` and `style` stay on the drop area.
- Every changeset is a `patch` ([v0-changeset-patch-policy](../decisions/v0-changeset-patch-policy.md)) and names a change in behaviour in a sentence starting "Behaviour change:".
- The repository is public: tracked files say "a branded consumer" and carry no request numbers.
- No commit signature; stage by path; no `git stash`.

## Facts and assumptions

The commands ran on 2026-12-30 in a copy of `61df708`.

### Facts

- F-1: `Checkbox` and `Switch` set their own id and never read the field — evidence: `packages/ui/src/components/Checkbox/Checkbox.tsx:30`, `packages/ui/src/components/Switch/Switch.tsx:38`.
- F-2: the hook gives every kind but `group` the field's id — evidence: `packages/ui/src/components/Field/field-context.tsx:141`. A field warns when two controls bind — evidence: `packages/ui/src/components/Field/Field.tsx:113`.
- F-3: `Dropzone` documents the filter it does not have — evidence: `packages/ui/src/patterns/Dropzone/Dropzone.tsx:25`. Its input is named by `title` — evidence: `packages/ui/src/patterns/Dropzone/Dropzone.tsx:96`.
- F-4: `DatePicker` submits `value.toISOString()` — evidence: `packages/ui/src/patterns/DatePicker/DatePicker.tsx:158`. The trigger shows `toLocaleDateString()`, the local day — evidence: `packages/ui/src/patterns/DatePicker/DatePicker.tsx:55`.
- F-5: ran: tests for every criterion below on the unchanged code → 21 of 27 failed; the six that passed guard what must stay. `day` failed with `expected '2026-04-15T05:00:00.000Z' to be '2026-04-15'`, so the test fails in a time zone behind UTC too.
- F-6: `Input` puts `className` on the box and `font-sans` on the input — evidence: `packages/ui/src/components/Input/Input.tsx:118`. `PasswordInput`, `TextField` and `PasswordField` spread their props to `Input`, so a new prop reaches it — evidence: `packages/ui/src/components/Input/PasswordInput.tsx:36`, `packages/ui/src/patterns/FieldBundles/FieldBundles.tsx:86`.
- F-7: ran: `grep -rnE 'toISOString|type="hidden"' packages/*/src` → of the controls that submit a value, only `DatePicker` uses `toISOString`; `DateRangePicker` has no `name` and no hidden input.
- F-8: an `IconGlyph` without a `label` is hidden from assistive technology already — evidence: `packages/icons/src/IconGlyph.tsx:82`.
- F-9: ran: a prototype of T1 to T5 → its 27 tests pass; those for the date also under `TZ=Asia/Dubai`, `America/Los_Angeles` and `UTC`; `tsc` is clean; the whole `ui` suite passes (3,502 tests, 29 of them the prototype's); axe finds nothing in a bound toggle or drop area.
- F-10: ran: `vi.stubEnv('TZ', 'Asia/Dubai')` in this repository's vitest → `new Date(2026, 3, 15).toISOString()` changes with it, so a test can set the time zone.
- F-11: the example that shows how to remove the search hint passes `shortcut={undefined}`, which keeps the hint — evidence: `apps/docs-site/examples/search-input/no-shortcut.tsx:4`, `packages/ui/src/components/Input/SearchInput.tsx:78`.

### Assumptions

- A-1: Chrome, Safari and Firefox give a dropped file the `type` their picker gives it. If wrong, a file is refused where `accept` holds only a MIME type; listing its extension too avoids that, and the JSDoc and the changeset say so. Settled by the by-hand drag in Safari and Firefox before the release.
- A-2: no application reads the time part of the submitted date. If wrong, its server sees a shorter value. The changeset says it. Settled by the maintainer, who approves V-5 with this plan.

## Approach

**Chosen for the toggles:** a fourth kind for `useFieldControl`, `'choice'`: a control with words of its own, of which a field may hold several. It takes everything from the field except the id. `Checkbox` and `Switch` use it when they have a `label`, `aria-label` or `aria-labelledby`, and `'input'` when they have no name, where the field's label becomes theirs. The deciding factor is SC-7.

- **Always `'input'`, as `Input` does:** rejected. Two toggles in one field would share an id, and pressing the second's words would toggle the first; a toggle beside an `Input` would share the input's id.
- **Bind only a toggle without a name:** rejected. `<Field label="Updates"><Checkbox label="Email me" /></Field>` is the common form, and its error would still reach nothing.

One consequence: the field's label toggles the control only when the control has no name of its own. Beside "Email me" the word "Updates" is a heading.

**Search hint: keep `⌘K`.** Removing the default would take the hint from every app that relies on it, for no fault in the component; `shortcut=""` hides it. What is wrong is the documentation, and T4 corrects that.

**`Input` icon: leave it.** The icons of the set are hidden already (F-8). An `icon` can also be text that carries meaning, such as `€`, and hiding that by default would take it away. T4 documents how to hide a decorative character.

**`inputClassName`, not a `mono` prop:** one prop answers any font, spacing or alignment of the value.

### Visible changes

- V-1: a toggle in a `Field` is announced with the field's label, hint and error, and has a red border when the field has an error. This includes one that shares a field with another control; an `id` of its own keeps it out, as for every control.
- V-2: a `Checkbox` or `Switch` with `aria-invalid` has a red border, in a `Field` or not, as the other controls have.
- V-3: `Dropzone` no longer passes on a dropped file that `accept` refuses, or more than one when `multiple` is false. When none is left `onFiles` is not called. The new `onReject` gets the files left out.
- V-4: `aria-*` props for naming and describing a `Dropzone` go to its file input, not to the drop area.
- V-5: `DatePicker` submits `2026-04-15`, not `2026-04-15T00:00:00.000Z`. `DateField` does too.
- V-6: a disabled `DatePicker` or `DateField` submits nothing.

## Risks and rollback

- R-1: a field with several toggles breaks. T1's tests press the second toggle's words, with and without `group`.
- R-2: an app that showed its own message for a refused file no longer hears of it. Named in the changeset; `onReject` tells the app.
- R-3: a UTC implementation of the date passes where the tests run in UTC. T3's tests set two time zones.
- **Rollback:** one commit per task, each revertible alone, except that T2's page text builds on T1's.
- **Migration:** N/A — no stored data; V-5 changes the format of a submitted value and is in the changeset.

## Specification

### Requirements

- FR-1: `useFieldControl` has the kind `'choice'`. (SC-1, SC-7)
- FR-2: `Checkbox` and `Switch` bind to a `Field` and show the invalid colour. (SC-1, SC-7)
- FR-3: `Dropzone` filters dropped files and gives the rest to `onReject`. (SC-2)
- FR-4: `Dropzone` binds to a `Field`. (SC-3)
- FR-5: `DatePicker` submits the local day as an ISO date, such as `2026-04-15`, and nothing when it is disabled. (SC-4)
- FR-6: `inputClassName` on `Input`; the hint and the icon are documented as they are. (SC-5)
- FR-7: `useEscapeWithin` is exported. (SC-6)

### Acceptance criteria

- AC-1 (FR-1, FR-2): a toggle without a name takes the field's label as its name, its messages, `aria-invalid`, `aria-required` and `border-err`; pressing the field's label toggles it; no warning; no axe finding.
- AC-2 (FR-1, FR-2): two toggles with words of their own in one `Field`, with `group` and without: different ids, each named by the field's label and then its own words, and pressing the second's words changes only the second. In a `group` field neither has `aria-required`.
- AC-3 (FR-2): with `aria-label` beside an `Input`, the toggle keeps its name and only the `Input` has the field's id. The render prop works as before. A toggle with an `id` that is not the field's is left alone.
- AC-4 (FR-3): a table of `accept`, `multiple` and dropped files gives the expected names; `onReject` gets exactly the others, and is not called when there are none.
- AC-5 (FR-4): in a `Field` the file input is named by the field's label and then the drop area's title, has its messages and states, and the area has `border-err`; no axe finding.
- AC-6 (FR-5): the submitted value is `2026-04-15` in `Asia/Dubai` and in `America/Los_Angeles`, at midnight and at 23:59, and empty when nothing is chosen. A disabled picker has no entry in the form's data.
- AC-7 (FR-6): `inputClassName="font-mono"` on `Input`, `PasswordInput` and `TextField` puts `font-mono` on the input in place of `font-sans`, and nothing on the box.
- AC-8 (FR-7): a test that imports `useEscapeWithin` from the package's entry closes an inner element on Escape and leaves the `Dialog` around it open.

### Non-functional targets

N/A — no performance, size or load target applies.

### Interfaces and data shapes

```ts
type FieldControlKind = 'input' | 'button' | 'group' | 'choice';
interface InputProps {
  inputClassName?: string;
}
interface DropzoneProps {
  onReject?: (files: File[]) => void; // dropped files that did not reach onFiles
}
function useEscapeWithin<T extends HTMLElement>(
  ref: RefObject<T | null>,
  handler: () => void,
  enabled?: boolean,
): void;
```

### Edge cases

- **`accept` that is empty, only commas, `*` or `*/*`:** everything is accepted (AC-4).
- **A toggle inside a `<label>` that the caller wraps around it:** the component cannot see that label, so it counts as a toggle without a name and takes the field's id. The `label` prop or an `id` of its own avoids it. Documented in T1 and named in its changeset.
- **A file with no type, `accept="application/pdf"`:** refused; `accept="application/pdf,.pdf"` takes it (AC-4).
- **Upper case, `B.PDF`:** accepted by `.pdf` (AC-4).
- **Several files, `multiple={false}`:** the first accepted one is passed (AC-4).
- **`controlId` on the field and a toggle with its own words:** the toggle takes that id when the caller gives it as its `id` too. Documented in T1.
- **An invalid `Date`:** submits an empty value. Today it throws (T3).
- **A year before 1000:** four digits, `0987-01-02` (T3).

## Verification

- **Setup:** `pnpm install --frozen-lockfile`.
- **Commands:** `pnpm exec turbo run build test typecheck lint --concurrency=3`, defined in `package.json` and `turbo.json`.
- **Baseline at `61df708`:** `ui` 3,473 tests pass; every package passed uncached on `7692eaa`, the last change to code.
- **Final check:** `pnpm exec turbo run build test typecheck lint --force --concurrency=3` → passes; `pnpm exec changeset status` → nothing above `patch`. SC-1 by AC-1 and AC-2, SC-2 by AC-4, SC-3 by AC-5, SC-4 by AC-6, SC-5 by AC-7, SC-6 by AC-8, SC-7 by AC-2 and AC-3.
- **By a person, before the release:** a file dragged from the desktop in Safari and Firefox; a screen reader on a toggle in a field.
- **After the build:** the coordinator corrects the pattern note `a-form-control-binds-to-its-field-with-usefieldcontrol`, which lists `Checkbox`, `Switch` and `Dropzone` as controls that do not bind.

## Tasks

### Conventions for every task

- Start with `pnpm install --frozen-lockfile` (Node 24, pnpm 9.12.0). Run commands from the repository root, one heavy command at a time.
- Tests need built dependencies: `pnpm exec turbo run build --filter=@ship-it-ui/ui^...` builds them; then `pnpm --filter @ship-it-ui/ui exec vitest run <path inside packages/ui>` runs one file.
- Tests use vitest with explicit imports, React Testing Library, `userEvent` and `vitest-axe`. Write the new tests first, run them on the unchanged code and say in your report which failed. Find elements by role and name. jsdom loads no Tailwind CSS: assert class tokens.
- eslint-plugin-react-hooks v7 is strict here: do not read or write a ref during render, and do not set state in an effect to follow a prop.
- Components: `className` merged with `cn`; semantic token classes only; logical properties in new classes. Every new prop is optional and has a JSDoc comment, from which the docs props tables are built. Remove or rename no export, prop or value.
- An example is `apps/docs-site/examples/<component>/<name>.tsx` with a default export (`'use client'` when it has state), shown on its page with `<LivePreview example="<component>/<name>" />`. After `pnpm exec turbo run build --filter=docs-site`, `bash -c "grep -rl 'Unknown example' apps/docs-site/out --include=index.html | wc -l"` prints 0.
- A changeset is a new file `.changeset/<name>.md`: `---`, one line `'<package>': patch` per package, `---`, a blank line, then plain sentences for someone using the component. Start a change in existing behaviour with "Behaviour change:".
- The repository is public: name no consumer or outside product, and no request number. Commit messages follow `type(scope): summary` and carry no agent signature, no `Co-Authored-By` trailer and no session link.
- No new dependency. Format what you touch: `pnpm exec prettier --write <files>`.
- If a test outside your card's Files fails because of your change, stop and report it. Do not edit `docs/agent/`, `.private/` or files outside your card. Stage by path; never `git add -A` or `git add .`; never `git stash`.

### T1 — Checkbox and Switch in a Field

- **Depends on:** none
- **Covers:** FR-1, FR-2, AC-1, AC-2, AC-3
- **Files:** `packages/ui/src/components/Field/field-context.tsx` (modify), `packages/ui/src/components/Field/field-context.test.tsx` (modify), `packages/ui/src/components/Field/Field.tsx` (modify), `packages/ui/src/components/Checkbox/Checkbox.tsx` (modify), `packages/ui/src/components/Checkbox/Checkbox.test.tsx` (modify), `packages/ui/src/components/Switch/Switch.tsx` (modify), `packages/ui/src/components/Switch/Switch.test.tsx` (modify), `apps/docs-site/examples/field/toggles.tsx` (new), `apps/docs-site/app/(docs)/components/field/page.mdx` (modify), `.changeset/toggles-bind-to-a-field.md` (new)
- **Do:**
  - Add `'choice'` to `FieldControlKind`, with a JSDoc line: a control with words of its own beside it, of which a field may hold several. In `useFieldControl` it takes no id from the field (as `'group'`), gets `aria-labelledby` with the label's id (as `'button'` and `'group'` do, unless the control has a name), gets `aria-required` only in a field without `group`, and never logs the warning about a kind and a `group` field.
  - A field warns when two controls take its id. `register` on the context now takes a boolean, whether the control takes the field's id: `register(kind !== 'choice')`. `Field` counts those that do in a second counter and warns on that one; the "no control bound" warning keeps using the count of all.
  - In `Checkbox` and `Switch` take `aria-describedby`, `aria-invalid`, `aria-required`, `aria-label` and `aria-labelledby` out of the props, and call `useFieldControl` with them and the `id` prop. The kind is `'choice'` when `label` is truthy or `aria-label` or `aria-labelledby` is given, else `'input'`. The id is `controlProps.id`, or the generated one as today.
  - Give the component's own `<label>` an id. When the field gave `aria-labelledby` (the caller gave none), append that id when there is a `label`, so the name is "Updates Email me". Spread `controlProps` after the other props, then `id` and `aria-labelledby`.
  - When the hook returns `invalid`, add `border-err` and `data-[state=checked]:border-err` (and `data-[state=indeterminate]:border-err` on `Checkbox`) after the existing border classes, so that `cn` replaces them. Leave the focus ring as it is: it is the control's only focus mark and the error ring is too faint for that.
  - Keep `TOGGLE_TAP_AREA`, the density classes and `[&>input]:transform-none!` as they are.
  - Tests, for both components: AC-1, AC-2 and AC-3, each with a spy on `console.warn`. In `field-context.test.tsx`: `'choice'` takes no id from the field, and two of them log nothing.
  - The example shows three fields: a `Switch` with no name in `<Field label="Deploy on merge" hint="…">`; a `Checkbox` with its own label in a required field with an error; two `Checkbox` in `<Field group label="Channels">`.
  - On the field page add `Checkbox` and `Switch` to the controls that bind, correct "The render prop", which names them as controls that do not, and say: a toggle without a name takes the field's label, and pressing the label toggles it; one with its own words keeps its own id, so a field can hold several; for a set use `<Field group>`; to give one the field's `controlId`, pass the same `id`; a toggle whose words are in a `<label>` you wrap around it counts as one without a name and takes the field's id, so use the `label` prop or give it an `id` of its own. The page says that one `Field` holds one control: add this exception there. Add `choice` to the JSDoc of `useFieldControl` where it says which kinds get `aria-labelledby`. Add `'choice'` to "Your own control".
  - Changeset for `@ship-it-ui/ui`. "Behaviour change:" sentences: a `Checkbox` or `Switch` in a `Field` is now announced with the field's label, hint, error and required mark, and has a red border when the field has an error, also when it shares the field with another control; an `id` of its own that is not the field's keeps it out; one whose words are in a `<label>` wrapped around it takes the field's id, which an `Input` beside it had before, so give it the `label` prop or an `id`; `aria-invalid` on either draws the red border anywhere.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes; `pnpm --filter @ship-it-ui/ui exec vitest run src/components/Checkbox src/components/Switch src/components/Field` → passes, and the new tests failed before the change; `pnpm exec turbo run build --filter=docs-site --concurrency=3` → passes and no page holds "Unknown example"
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T2 — Dropzone: the files it accepts, and its Field

- **Depends on:** T1
- **Covers:** FR-3, FR-4, AC-4, AC-5
- **Files:** `packages/ui/src/patterns/Dropzone/Dropzone.tsx` (modify), `packages/ui/src/patterns/Dropzone/Dropzone.test.tsx` (modify), `apps/docs-site/examples/dropzone/in-field.tsx` (new), `apps/docs-site/app/(docs)/patterns/dropzone/page.mdx` (modify), `apps/docs-site/app/(docs)/components/field/page.mdx` (modify), `.changeset/dropzone-filters-and-binds.md` (new)
- **Do:**
  - In `onDrop`, keep the files `accept` allows, then the first one when `multiple` is false; call `onFiles` when any is left. Then call the new optional `onReject?: (files: File[]) => void` with the files that were left out, for either reason, when there are any. The component shows nothing itself. A private function reads `accept` as a file input does: split on commas, trim, lower case, and drop each part that neither starts with `.` nor holds a `/` (empty, `*`, `pdf`), since it names no type; none left, or a part `*/*`, means everything is accepted; a part starting with `.` matches the end of the name; one ending in `/*` matches the start of the type, with the slash; any other matches the whole type. Compare in lower case. Do not filter the `change` handler of the input: the browser's picker applied `accept`, and the person may have overridden it.
  - Bind to a `Field`: take `aria-describedby`, `aria-invalid`, `aria-required`, `aria-label` and `aria-labelledby` out of the props and give them to `useFieldControl` (kind `'input'`), and spread `controlProps` on the file input. Do not pass `id` to the hook: the `id` prop stays on the drop area, and the input takes the field's id by itself.
  - Name: with `aria-label` or `aria-labelledby` from the caller, that. Else in a field with a label (`labelled`), `aria-labelledby` with `useFieldLabelId()` and the id of the title element, which gets one from `useId`. Else `aria-label` as today.
  - When `invalid` and nothing is being dragged over it, the area has `border-err` in place of `border-border-strong`.
  - JSDoc: `accept` applies to dropped files, by name and by the type the browser reports, and is no check of a file's content; list extensions beside MIME types; `id` is the drop area's, and `controlId` on `Field` sets the input's.
  - Tests: a table for AC-4: `.pdf` with `multiple={false}` and `a.exe`, `b.png` → not called; `.pdf` with `a.exe`, `B.PDF` → `B.PDF`; `image/*, .pdf` with a PNG, `b.pdf` and a text file → the first two; `application/pdf` with a typed file and an untyped `b.pdf` → the first; `multiple={false}` with two files → the first; `.pdf`, `multiple={false}` with `a.exe`, `b.pdf`, `c.pdf` → `b.pdf`; `' , '`, `*` and `*/*` → everything. In each row `onReject` gets exactly the files that `onFiles` did not, and is not called when there are none. Then AC-5 with axe, and a caller's `aria-label`.
  - The example: a `Dropzone` with `accept=".pdf"` in a required `Field` with a hint, and a `FileChip` for each chosen file. Add `Dropzone` to the field page's list of controls that bind.
  - Changeset for `@ship-it-ui/ui`. "Behaviour change:" sentences: a dropped file that `accept` refuses, and every file after the first when `multiple` is false, no longer reach `onFiles`, which is not called when none is left; the new `onReject` gets them, so that an app can say why; naming and describing `aria-*` props now go to the file input.
- **Verify:** `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes; `pnpm --filter @ship-it-ui/ui exec vitest run src/patterns/Dropzone` → passes, and the new tests failed before the change; `pnpm exec turbo run build --filter=docs-site --concurrency=3` → passes and no page holds "Unknown example"
- **Kind:** code · **Size:** M · **Reversibility:** safe

### T3 — DatePicker submits the day it shows

- **Depends on:** none
- **Covers:** FR-5, AC-6
- **Files:** `packages/ui/src/patterns/DatePicker/DatePicker.tsx` (modify), `packages/ui/src/patterns/DatePicker/DatePicker.test.tsx` (modify), `apps/docs-site/app/(docs)/patterns/date-picker/page.mdx` (modify), `.changeset/date-picker-submits-the-day.md` (new)
- **Do:**
  - Replace `value.toISOString()` in the hidden input with a private function that writes `getFullYear()` (four digits), `getMonth() + 1` and `getDate()` (two digits each), joined with hyphens, and returns `''` for an invalid date. Do not cut a UTC string: it is the fault. Give the hidden input `disabled={disabled}`, so that a disabled picker submits nothing, as `Select` and `Combobox` do.
  - JSDoc on `name`: the form gets the chosen day as `2026-04-15`, as a native date input gives it, or an empty value.
  - Tests read `new FormData(form).get(name)`. Set the time zone with `vi.stubEnv('TZ', …)` and undo it with `vi.unstubAllEnvs()` after each: `Asia/Dubai` and `America/Los_Angeles`, with `new Date(2026, 3, 15)` and `new Date(2026, 3, 15, 23, 59)` → `2026-04-15`. Also: nothing chosen → `''`; an invalid date → `''`; year 987 → `0987-01-02` for 2 January; a day pressed in the calendar is the day submitted; a disabled picker with a value has no entry in the form's data.
  - A section "In a form" on the page. It warns that `new Date('2026-04-15')` is midnight UTC, which is the day before in the Americas; a server or script should read the three parts.
  - Changeset for `@ship-it-ui/ui`. "Behaviour change: `DatePicker` and `DateField` with `name` now submit the chosen day, such as `2026-04-15`, not a UTC time such as `2026-04-14T20:00:00.000Z`, which could be the day before." `onValueChange` still gives a `Date`. "Behaviour change:" a disabled `DatePicker` or `DateField` no longer submits its value.
- **Verify:** `bash -c 'for tz in UTC Asia/Dubai America/Los_Angeles; do TZ=$tz pnpm --filter @ship-it-ui/ui exec vitest run src/patterns/DatePicker || exit 1; done'` → passes three times, and the new tests failed before the change; `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3` → passes
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T4 — inputClassName, and what the hint and the icon do

- **Depends on:** none
- **Covers:** FR-6, AC-7
- **Files:** `packages/ui/src/components/Input/Input.tsx` (modify), `packages/ui/src/components/Input/Input.test.tsx` (modify), `packages/ui/src/components/Input/PasswordInput.test.tsx` (modify), `packages/ui/src/patterns/FieldBundles/FieldBundles.test.tsx` (modify), `packages/ui/src/components/Input/SearchInput.tsx` (modify), `apps/docs-site/examples/input/monospace.tsx` (new), `apps/docs-site/app/(docs)/components/input/page.mdx` (modify), `apps/docs-site/examples/search-input/no-shortcut.tsx` (modify), `apps/docs-site/app/(docs)/components/search-input/page.mdx` (modify), `.changeset/input-class-name.md` (new)
- **Do:**
  - `Input` takes `inputClassName?: string`, merged last into the `<input>`'s `cn` call; `className` stays on the box. `PasswordInput`, `TextField` and `PasswordField` pass it on without a change of their own: test one of each. `SearchInput` does not get it.
  - JSDoc on `icon`: an `IconGlyph` without a `label` is hidden from screen readers; text is not, so wrap a decorative character in `<span aria-hidden>`.
  - `SearchInput`, documentation only: the JSDoc of `shortcut` says that the default is `⌘K`, or none with `density="touch"`, that `''` hides it, and that the field does not listen for the key. Change no behaviour. The example `no-shortcut.tsx` passes `shortcut={undefined}`, which shows the hint: make it `shortcut=""`, and say the same on the page.
  - Example `input/monospace`: a field for a colour code with `inputClassName="font-mono"`.
  - Changeset for `@ship-it-ui/ui`: the new prop. The documentation needs none.
- **Verify:** `pnpm --filter @ship-it-ui/ui exec vitest run src/components/Input src/patterns/FieldBundles` → passes, and the new tests failed before the change; `pnpm exec turbo run test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes; `pnpm exec turbo run build --filter=docs-site --concurrency=3` → passes; `grep -c 'shortcut=""' apps/docs-site/examples/search-input/no-shortcut.tsx` → 1
- **Kind:** code · **Size:** S · **Reversibility:** safe

### T5 — Export useEscapeWithin

- **Depends on:** none
- **Covers:** FR-7, AC-8
- **Files:** `packages/ui/src/hooks/index.ts` (modify), `packages/ui/src/hooks/useEscapeWithin.ts` (modify), `packages/ui/src/hooks/useEscapeWithin.test.tsx` (new), `packages/ui/README.md` (modify), `.changeset/use-escape-within.md` (new)
- **Do:**
  - Export `useEscapeWithin` from `packages/ui/src/hooks/index.ts`, after `useEscape`. The package's entry exports that file already. Do not export `isComposing`.
  - Add to its JSDoc a short example, and that the element is looked up when `enabled` turns true: pass whether the thing Escape dismisses is shown. Change no behaviour.
  - The test imports from `'../index'` of the package's source entry (`packages/ui/src/index.ts`): a control inside an open `Dialog` shows a list; Escape in it closes the list and the `Dialog` stays; a second Escape closes the `Dialog`; Escape while composing (`isComposing: true`) calls nothing.
  - Name the hook in the list of hooks in `packages/ui/README.md`.
  - Changeset for `@ship-it-ui/ui`: the hook, and when to use it instead of `useEscape`: inside a dialog, a drawer or a popover, for something that should close before the overlay does.
- **Verify:** `pnpm --filter @ship-it-ui/ui exec vitest run src/hooks` → passes, and the new test failed before the export; `pnpm exec turbo run build test typecheck lint --filter=@ship-it-ui/ui --concurrency=3` → passes; `grep -c useEscapeWithin packages/ui/dist/index.d.ts` → at least 1
- **Kind:** code · **Size:** S · **Reversibility:** safe

### Execution order

```mermaid
graph TD
  T1["T1: Checkbox and Switch in a Field"]
  T2["T2: Dropzone: the files it accepts, and its Field"]
  T3["T3: DatePicker submits the day it shows"]
  T4["T4: inputClassName, and what the hint and the icon do"]
  T5["T5: Export useEscapeWithin"]
  T1 --> T2
```

- Wave 1: T1, T3, T4, T5 (can run in parallel)
- Wave 2: T2
- Critical path: T1 → T2

## Open questions

None open. The maintainer settled these on 2026-12-30:

- `Dropzone` tells the app about refused files with an optional `onReject(files)`: built in T2.
- A disabled `DatePicker` submits nothing: built in T3.
- The search hint keeps its default, and T4 corrects the documentation.

## Audit

**The code, 2026-12-30.** An independent reviewer read all five commits and tried them in Chrome. Nothing blocked. Two faults are fixed in `0ee8e5e`: one Escape closed both of two nested things that use `useEscapeWithin`, and now closes only the innermost; a `Dropzone` with the `id` of its `Field`'s `controlId` put that id on two elements, which left the field's label dead. No one has reviewed the fixes yet; the reviewer of the boards plan was asked to.

**The plan.**

The planner prototyped T1 to T5 (F-9), without `onReject` and the disabled `DatePicker`. An independent reader ran that prototype with both added on 2026-12-30: 365 tests of the components concerned pass. Its one serious finding, that `accept="*/*"` refused every file, and its smaller ones are in the cards.

## Status

Approved by the maintainer on 2026-12-30, together with the four other plans that were left, to be built on `consumer-requests-2026-12` and pushed there as each part passes. No pull request and no release.

**Built on 2026-12-30**, all five tasks, pushed to the branch.

Still to be shown, by a person: Safari and Firefox (the types a browser reports for dropped files), a touch device and a screen reader.

| Task                              | Commit    |
| --------------------------------- | --------- |
| T1 Checkbox and Switch in a Field | `2f63ddb` |
| T2 Dropzone                       | `62a2a9a` |
| T3 DatePicker                     | `53dc2f7` |
| T4 `inputClassName`               | `75a5e6d` |
| T5 `useEscapeWithin`              | `53a2e31` |
| Fixes after the review            | `0ee8e5e` |

Checks: build, tests, types and lint of `ui` (3,585 tests at `0ee8e5e`) and the docs build pass; the date tests pass in UTC, Asia/Dubai and America/Los_Angeles; `picker-check.mjs`, `overlay-check.mjs`, `layout-check.mjs` and `tap-check.mjs` passed at `53a2e31`, the overlay and layout ones again with the fixes.

## Related

- [a-form-control-binds-to-its-field-with-usefieldcontrol](../patterns/a-form-control-binds-to-its-field-with-usefieldcontrol.md): the pattern T1 and T2 follow and extend
- [field-binding-and-form-drawer](field-binding-and-form-drawer.md): left these controls out
- [consumer-requests-of-december-2026-what-was-declined-or-chan](../decisions/consumer-requests-of-december-2026-what-was-declined-or-chan.md): why `FieldBoundary` stays private
- [radix-dialog-takes-escape-before-a-controls-own-handler](../scars/radix-dialog-takes-escape-before-a-controls-own-handler.md): why `useEscapeWithin` exists

---
type: open-question
status: answered
created: 2026-12-11
updated: 2026-12-11
summary: 'A Combobox with `name` submits two form entries under that name: the typed label (its text input) and the chosen value (a hidden input), so FormData.get() returns the label. Fixing it changes what forms receive; the mai…'
paths: [packages/ui/src/patterns/Combobox/Combobox.tsx]
---

# Should a named Combobox submit only its value?

> Answered: Answered and fixed by plan accessibility-defect-fixes on next-release (completed 2026-12-17)

## Context

`Combobox` puts `name` on its visible text input and also renders a hidden
input with the same name holding the selected option's value. A reviewer of
[[component-behaviour-additions]] checked it on 2026-12-11 with a throwaway
test: `FormData.getAll('fruit')` gave `["Apple", "apple"]`, so
`FormData.get('fruit')` returns the label, not the value.

The defect is older than that plan. The plan made it easier to meet: Enter in a
closed Combobox is now left to the browser, so it submits the enclosing form.

## Tried

Nothing was changed. Dropping `name` from the text input would make the form
submit the value alone, which is what the hidden input is there for, but it
changes what an existing form receives from `get(name)`: the value where it got
the label.

## Open

- Is the label under `name` relied on anywhere, or is it an accident?
- If it is an accident: remove `name` from the text input, and list the change
  for consumers in the changeset.

## Answer

The maintainer decided on 2026-12-16 that the label under `name` is an
accident: a named Combobox submits only the chosen option's value. Built by
plan [[accessibility-defect-fixes]] (`ee82c5a`): the text input no longer takes
`name`, so the form gets the hidden input's value alone, and an empty string
when nothing is chosen. The `name` prop's JSDoc and the Combobox docs page say
so, and the plan's changeset tells consumers that a form which read the label
under that name now gets the value.

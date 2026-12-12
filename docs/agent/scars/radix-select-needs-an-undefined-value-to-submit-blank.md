---
type: scar
status: active
created: 2026-12-11
updated: 2026-12-11
summary: Wrapping Radix Select and tempted to always pass a controlled value, with "" for "nothing chosen"? Its hidden form field has a blank option only while the value is undefined; with "" a named Select submits its first opt…
paths: [packages/ui/src/components/Select/Select.tsx]
---

# Radix Select submits its first option when given an empty string instead of undefined

## What Happened

The high-level `Select` (`packages/ui/src/components/Select/Select.tsx`) was
being changed to accept an option whose value is `''` (for "All"). Radix forbids
an item with that value, so the option is given a stand-in value inside the
component and the wrapper translates both ways. The first design had the
wrapper always pass Radix a controlled value, with `''` when nothing was
selected.

The task agent stopped before writing code, on 2026-12-11, because that breaks
every ordinary Select. Radix 2.2.6 renders a hidden native `<select>` for form
submission and adds a blank `<option value="">` to it only while its own value
is `undefined` (`node_modules/@radix-ui/react-select/dist/index.mjs`, the
`SelectBubbleInput` children). Checked with a throwaway form test:

- uncontrolled, no default (as before): `FormData` gives `""` and
  `form.checkValidity()` is false, so `required` blocks the form;
- Radix given `value=""`: `FormData` gives the first option's value and
  `checkValidity()` is true.

## Tripwire

Turning "no value" into `''` on the way into `RadixSelect.Root`, or making an
uncontrolled Radix Select controlled "to keep things simple".

## Why It Hurt

It would have shipped as a silent data error: a filter or a form field the user
never touched would submit its first option.

## What To Do Instead

The component has two modes, chosen by whether the options contain an
empty-valued one. Without one, `value`, `defaultValue`, `onValueChange` and
`name` go to Radix untouched. With one, Radix is controlled with the translated
value, `name` is kept off Radix, and a hidden input submits the real value.
`required` cannot hold in the second mode, and one leak remains there: inside a
`<form>`, Radix's unnamed native select still fires a bubbling `change` event
whose `target.value` is the stand-in.

## Related

- [[component-behaviour-additions]]: the plan, and the correction recorded in its Status

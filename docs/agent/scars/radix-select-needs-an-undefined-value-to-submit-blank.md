---
type: scar
status: active
created: 2026-12-11
updated: 2026-12-12
summary: How the Select wrapper drives Radix depends on the Radix release. On 2.2.6 a value of "" made a named Select submit its first option; on 2.4.4 (in use since 2026-12-12) "" is safe, a form reset restores the mounted value, and an empty item no longer throws. Re-read the hidden native select after any upgrade
paths: [packages/ui/src/components/Select/Select.tsx]
---

# Radix Select submits its first option when given an empty string instead of undefined

Updated 2026-12-12: this was written against `@radix-ui/react-select` 2.2.6. The
repository moved to 2.4.4 that day (see
[[two-copies-of-radix-focus-internals-loop-forever]]), and three things in it
are different now; "On 2.4.4" below says which. The lesson stands: what the
wrapper may pass to Radix is decided by Radix's hidden native select, so read
`SelectBubbleInput` in the installed release before changing how the wrapper
drives it, and after every upgrade.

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
On 2.2.6 `required` could not hold in the second mode, and inside a `<form>`
Radix's unnamed native select fired a bubbling `change` event for every value
change, whose `target.value` was the stand-in.

## On 2.4.4

Checked by a task agent and two reviewers on 2026-12-12 against the installed
source and with tests (`packages/ui/src/components/Select/Select.test.tsx`):

- Radix adds its blank native option for `''` as well as `undefined` (unless an
  option already has the value `''`), so `''` at the root now submits blank and
  keeps `required` blocking. The two modes are kept anyway: `''` at the root
  still means "nothing chosen" and shows the placeholder.
- A Radix item with `value=""` no longer throws; choosing it shows the
  placeholder. The stand-in is still what makes an empty-valued option a real
  choice.
- Radix listens for the form's `reset` event and sets the value back to what it
  was on mount. Without a default that is `undefined`, and it reached an
  `onValueChange` typed `(value: string) => void`; the wrapper now reports `''`.
  With an empty-valued option and nothing chosen at mount, a reset selects that
  option, and a `required` Select then lets the form through.
- `required` holds in the second mode: the form is blocked until something is
  chosen, the empty-valued option included.
- The hidden native select fires a bubbling `change` only for a choice the user
  makes, not for a value the caller sets. For the empty-valued option its
  `target.value` is still the stand-in.

## Related

- [[component-behaviour-additions]]: the plan, and the correction recorded in its Status
- [[field-binding-and-form-drawer]]: the plan that moved to 2.4.4, and the review that found what changed

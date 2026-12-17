---
type: open-question
status: answered
created: 2026-12-12
updated: 2026-12-12
summary: 'While FormDrawer is submitting, a screen reader hears nothing: Save becomes disabled and busy, with no live region. Announcing it needs a new prop for the status text; the maintainer decides whether to add one'
paths: [packages/ui/src/patterns/FormDrawer/*]
---

# Should FormDrawer announce that it is saving?

> Answered: Answered and fixed by plan accessibility-defect-fixes on next-release (completed 2026-12-17)

## Question

While `FormDrawer` has `submitting`, the Save button gets native `disabled`
and `aria-busy`, its spinner is `aria-hidden`, and nothing else changes. Should
the drawer say that it is saving, and should Save stay focusable?

## What is known

Found by the accessibility reviewer of the plan
[[field-binding-and-form-drawer]] on 2026-12-12, by reading the code and a DOM
dump in jsdom; not tried with a screen reader.

- There is no live region, so nothing is announced when the submit starts.
- A keyboard user who pressed Save has focus on a button that becomes disabled.
  jsdom keeps focus there; browsers that follow the HTML focus fix-up rule move
  it to the page body. Not tried in a browser.
- The lock is by design: while `submitting`, no close button, Escape and a
  click outside do nothing, Cancel is disabled. If the caller never clears
  `submitting`, the user cannot leave. The docs page and the prop's JSDoc now
  tell callers to clear it when the request ends, success or failure.

## Options

1. A visually hidden `role="status"` in the footer, with its text from a new
   prop (the package hard-codes no English beyond default labels, so the text
   needs a prop with a default such as "Saving…").
2. Keep Save focusable while busy (`aria-disabled` in place of `disabled`),
   which changes `Button`'s `loading` behaviour for every caller.
3. Leave it: the caller announces the outcome with a toast when the request
   ends.

## Who decides

The maintainer, who also has the screen-reader checks for this plan.

## Answer

The maintainer decided on 2026-12-16 that the drawer announces the save and
that Save keeps its focus: options 1 and 2, with option 2 confined to
`FormDrawer` so `Button`'s `loading` is unchanged for every other caller. Built
by plan [[accessibility-defect-fixes]] (`b88956e`): while `submitting`, the
submit button is `aria-disabled` and `aria-busy` with a decorative spinner, in
place of `loading`, so it keeps focus, and a submit from it is ignored;
`submitDisabled` still disables it natively. A `StatusRegion` in the footer,
always in the page, announces the new `submittingLabel` prop (default "Saving
your changes.") while submitting. The FormDrawer docs page describes both.

## Related

- [[field-binding-and-form-drawer]]

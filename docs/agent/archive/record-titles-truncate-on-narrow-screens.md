---
type: open-question
status: answered
created: 2026-12-13
updated: 2026-12-13
summary: At 320px a RecordRow or RecordCard title shows a few characters ("payment-…") because status, meta and actions never shrink. Wrap the title to two lines, or move status and meta under it when narrow? Maintainer decides.
paths: [packages/ui/src/patterns/RecordCard/*, packages/ui/src/patterns/RecordRow/*]
---

# Record titles are cut short on narrow screens

> Answered: The maintainer answered on 2026-12-13: "Make it configurable". RecordCard and RecordRow take titleLines (1 by default, 2, 3 or 'all'), commit 65fa0cd.

## The question

The accessibility reviewer of the filters-and-records plan (2026-12-13) found the problem in a 320px pane:

- The docs' own record list showed "payment-…" and "notify-di…".
- The status badge, meta text and action buttons never shrink, and the title is truncated to one line, so nothing on the screen shows the full name.
- This loses information under WCAG 1.4.10 (reflow).

The truncation was a design choice in the plan. It keeps rows one line tall and the focus ring whole. So it was left as it is and not fixed in the fix round.

## Options

1. **Clamp the title to two lines** (`line-clamp-2`) in place of `truncate`. Rows grow in height, and the title button keeps truncating itself.
2. **Move status and meta under the title** when the row is narrow, using a container query on the row. The record-row docs would need a section on it.
3. **Leave it** and document a `title` tooltip or the detail view as the way to see the full name.

## Owner and default

The maintainer decides. If nobody answers, the default is to leave it, which is option 3 without the tooltip.

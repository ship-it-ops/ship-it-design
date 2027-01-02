---
'@ship-it-ui/ui': patch
---

Behaviour change: on a right-to-left page, the Left and Right arrow keys of `Tree`, `Calendar`, `SwatchGroup` and `Rating` follow the reading direction, and an `OTP` code reads left to right. A left-to-right page is unchanged.

In a `Tree`, Left opens a closed branch or moves to its first child, and Right closes it or moves to the parent. Its rows are indented from the right, and the marker of a closed branch points left.

In a `Calendar`, and so in `DatePicker` and `DateRangePicker`, Left moves to the day after and Right to the day before, which is where the mirrored week grid draws them.

In `SwatchGroup` and `Rating`, Left selects the next one and Right the previous one. Up and Down are unchanged.

These keys follow the direction drawn at the component, so they are also right in a right-to-left region of a left-to-right page, and in a left-to-right region of a right-to-left one.

The boxes of an `OTP` run left to right in both directions, as digits do in right-to-left text, and its arrow keys are unchanged: Left is the box on the left. Under `<html dir="rtl">` or a right-to-left `DirectionProvider` the group stands at the right of its row, the side reading begins on. A `justify-` class in `className` places it elsewhere.

---
'@ship-it-ui/ui': patch
---

Behaviour change: on a right-to-left page, `Tabs`, `RadioGroup`, `SegmentedControl`, `Slider`, `Accordion` and `ScrollArea` now follow the page's direction. Inside `<html dir="rtl">`, `Tabs`, `RadioGroup`, `SegmentedControl`, `Slider` and `ScrollArea` used to be drawn left-to-right, and their arrow keys moved as on a left-to-right page. Now they are drawn right-to-left: in tabs, a radio group and a segmented control the Left arrow key moves to the next item, a slider fills from the right, and a scroll area has its vertical scrollbar on the left. In a horizontal accordion the Left arrow key now moves to the next trigger. The value text beside a slider is aligned to its end and an accordion trigger's text to its start, and the enlarged tap area of a scroll area's thumb stays centred on the thumb. A `dir` prop on any of the six still wins.

Behaviour change: Radix's own `DirectionProvider` no longer reaches these six. An app that used it sets `dir` on `<html>`, or uses this library's `DirectionProvider`.

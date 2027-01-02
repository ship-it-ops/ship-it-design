---
'@ship-it-ui/ui': patch
---

Behaviour change: on a right-to-left page, a strip of `Tabs` or `SectionNav` that scrolls sideways now brings its current item into view, the active tab or the current link, as it does on a left-to-right page. The strip used to go back to its start instead, which could leave that item out of sight. The item is also brought into view again when the reading direction changes, because a browser puts a strip back to its start when its direction flips.

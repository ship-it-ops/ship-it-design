---
'@ship-it-ui/markdown': patch
---

`Markdown` names each link from a footnote back to its reference by number, so no two share a name: "Back to reference 1", "Back to reference 2", and "Back to reference 1-2" for a second reference to the same note. `labels.footnoteBack` still takes a string, now followed by those numbers, or takes a function that is given the note's number and the reference's count and returns the whole name.

---
'@ship-it-ui/markdown': patch
---

`MermaidDiagram`'s check before drawing now reads the whole text with its CSS escapes decoded, so
a style statement it did not know by name (a C4 `UpdateElementStyle` or `UpdateRelStyle`, a gantt
`todayMarker`, a sequence `rect`) can no longer load from another host through an escape such as
`\75rl(`. It is also precise: a loading call is refused only when what follows it could name
another host, or it is left open at the end of its line, and `@import` only as a real import rule,
so ordinary diagrams it used to refuse draw again (`url(Home)`, `+url(String) String`, "Uses
@import in the build"). Text over 50,000 characters is refused at once with the new `tooLong`
label, reported to `onError` as `'blocked'`, and the check takes time in step with the text's
length. Diagrams waiting for Mermaid share one 20-second loading limit, each draw has its own
20-second limit, and a later diagram tries a failed download again. A C4 diagram no longer takes
the accessible name of the diagram drawn before it, and in forced colours the labels keep the
theme's text colour.

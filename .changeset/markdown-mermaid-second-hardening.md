---
'@ship-it-ui/markdown': patch
---

`MermaidDiagram`'s check before drawing now reads the whole text with its CSS escapes decoded, so
a style statement it did not know by name (a C4 `UpdateElementStyle` or `UpdateRelStyle`, a gantt
`todayMarker`, a sequence `rect`) can no longer load from another host through an escape such as
`\75rl(`. It also refuses fewer ordinary diagrams: a loading call is refused only when anything
from its parenthesis to the end of its line holds `//`, a `:` or a backslash, when it is left open
at the end of its line, or when a quote or a comment stands between its parentheses, and `@import`
is refused unless a space and a word other than `url` follow it, so some ordinary diagrams it used to refuse
draw again
(`url(Home)`, `+url(String) String`, "Uses @import in the build"). Some harmless text is still
refused, such as a method `+url(base: string): string`; the docs list it. The default `blocked`
message now says that the diagram was not drawn because its text looks as if it could load an image
or a style from another place, which holds for every refusal. Text over 50,000 characters, counted
over the whole text, is refused at once with the new `tooLong` label, reported to `onError` as
`'blocked'`, and the check takes time in step with the text's length. Diagrams waiting for Mermaid
share one 20-second loading limit, each draw has its own 20-second limit, and a later diagram tries
a failed download again. A C4 diagram no longer takes the accessible name of the diagram drawn
before it, and in forced colours the labels keep the theme's text colour.

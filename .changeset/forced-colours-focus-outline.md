---
'@ship-it-ui/ui': patch
'@ship-it-ui/shipit': patch
'@ship-it-ui/graph-editor': patch
'@ship-it-ui/map': patch
---

Keyboard focus now stays visible in forced colours, such as a high-contrast theme: the base
stylesheet gives every control that takes keyboard focus, an app's own included, a focus outline
there, and a control opts out with `forced-colors:!outline-none`. Framed fields show that outline on
their frame, focus rings that a container used to clip now show in full, and graph-editor nodes and
the map canvas show keyboard focus. `cn()` now keeps `outline-hidden` when an outline colour follows
it.

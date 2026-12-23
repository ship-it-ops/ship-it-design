---
'@ship-it-ui/ui': patch
---

`EmptyState` takes `live`, so a screen reader can announce it when it appears.
`live="polite"` wraps the title and the description in a `role="status"`
region; `live="assertive"` wraps them in a `role="alert"`, which interrupts what
is being read, so keep it for a failure. The icon, the chips and the action stay
outside the region, and the layout does not change. The default, `'off'`, renders
exactly as before. A polite region that appears with its text already in it is
not announced by every screen reader, so a component that must announce an
empty result reliably keeps its own status region mounted.

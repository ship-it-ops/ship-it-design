---
'@ship-it-ui/ui': patch
---

A press anywhere in the box of `Input`, `SearchInput` or `PasswordInput` puts focus in the input, so under touch density the whole box is the tap target.

Behaviour change: a press on the box's padding or icon now moves focus to the input, and a clickable card or row around a field no longer also acts on that press.

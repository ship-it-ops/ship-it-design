---
'@ship-it-ui/tokens': patch
---

Behaviour change: in the light theme `okText`, `warnText` and `errText` are darker, so that words in them reach 4.5:1 on the tints of badges, banners and listing cards.

- `okText`: `oklch(0.5 0.17 150)` is now `oklch(0.44 0.17 150)`.
- `warnText`: `oklch(0.5 0.17 75)` is now `oklch(0.47 0.17 75)`.
- `errText`: `oklch(0.5 0.19 25)` is now `oklch(0.49 0.19 25)`.

A config that sets these roles is not affected.

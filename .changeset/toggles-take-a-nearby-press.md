---
'@ship-it-ui/tokens': patch
'@ship-it-ui/ui': patch
---

Behaviour change: `Switch`, `Checkbox` and `Radio` take a press just outside what is drawn. At every density, a press up to 12px from the middle of the control now toggles it; at touch density, up to 22px. What is drawn is the same size as before. A control at the very edge of a box that scrolls and has no padding can make that box scroll by 4px. Padding on the box prevents it, and so does `--density-comfortable-toggle-tap-area: 0px`. `Checkbox` and `Radio` are positioned now, as `Switch` was: give your own sticky header a `z-index`, so that they scroll under it.

Behaviour change: at touch density a `Switch` with its label is 44px high, as `Checkbox` and `Radio` already are, so a tap just below one switch no longer toggles the next.

The tokens package has five new density tokens: `tapMin`, `tapArea`, `toggleTapArea`, `pickerMinH` and `tableCheckSize`.

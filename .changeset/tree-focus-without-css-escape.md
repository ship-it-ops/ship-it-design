---
'@ship-it-ui/ui': patch
---

`Tree` moves the focus with the arrow keys in a test DOM that lacks `CSS.escape`, such as jsdom 29 and the one jest brings, where it threw before.

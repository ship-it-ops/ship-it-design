---
'@ship-it-ui/ui': patch
---

`Button` takes `wrap`, which lets a long label take several lines instead of making the button wider than its container. The button grows in height, and a label that fits on one line keeps the height of its size. It works with every variant and with `asChild`.

`TextLink` takes `variant="underlined"`, which has the colour of the text around it and is always underlined. Use it for a link in running text that should not draw the eye, since it does not rely on colour.

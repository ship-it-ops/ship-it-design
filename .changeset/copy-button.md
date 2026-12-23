---
'@ship-it-ui/ui': patch
---

Adds `CopyButton`, a button that copies a piece of text to the clipboard and says so, with no toast
provider. Pass the text in `value`, or a function that returns it when the button is pressed. Once
the text is copied the glyph turns into a check for `resetAfter` milliseconds (2,000 by default), a
screen reader hears `copiedLabel` ("Copied") through the button's own status region, and `onCopy`
is called. When copying fails, because the page has no clipboard or the browser refuses, a screen
reader hears `failedLabel` ("Copy failed") and `onError` is called. Without children it is an icon
button named by `copyLabel` ("Copy"); with children it shows them beside the glyph. It takes
`size` and `variant` (`ghost`, `secondary` or `outline`), forwards a ref to the button, and shows
a focus outline in forced-colours mode.

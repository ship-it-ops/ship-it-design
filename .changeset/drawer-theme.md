---
'@ship-it-ui/ui': patch
---

`Drawer` takes two new props:

- `theme` (`'light'` or `'dark'`) sets the theme of the drawer's content, so a
  drawer opened from a region with its own theme, such as a dark navigation
  rail, matches it. Without it, the drawer takes the document's theme, as
  before. The overlay always takes the document's theme.
- `onCloseAutoFocus` is called when the drawer has closed and focus is about
  to move. A drawer opened through `open` from a button of your own can call
  `event.preventDefault()` and focus that button, so focus returns to it after
  Escape instead of falling to the page body.

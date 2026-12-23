---
'@ship-it-ui/ui': patch
---

Adds `CodeBlock`, a block of code, or of any text to be read exactly as written (a URL, a command,
a log), with a copy button. Pass the text in `code`; it is what the block shows and always what the
button copies. To show highlighted code, pass the markup from your own highlighter as `children`:
the block does no highlighting and adds no dependency. A header above the code holds an optional
`title`, such as a file name, a `language` label and the copy button, which `copyable={false}`
removes; `copyLabel`, `copiedLabel` and `failedLabel` are passed to it. The code area is a
focusable group, so it can be scrolled from the keyboard, named by the `title` or by `codeLabel`
("Code"). `wrap` wraps long lines instead of scrolling sideways, and `maxHeight` bounds the height
of the code area. It forwards a ref to its root `div`. The code area is laid out left to right in a right-to-left page too, so its lines start at
the left edge and keep their indentation, while the header follows the page's direction.

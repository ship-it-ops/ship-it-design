---
'@ship-it-ui/tokens': patch
---

Errors and warnings about `ship-it.config` quote the text they echo from it as
an escaped string, so a key, density or value that contains a line break shows
as `\n` on one line instead of starting a new line in the build log. A line or
paragraph separator, or a C1 control character such as U+0085, shows as its
`\u` escape. A radius or density size given as something other than a string
(a number, an object, or `undefined`) is now reported with its key, for example
`Invalid CSS length for density.touch.controlHMd: expected a string such as
"36px", got undefined.`, where it used to fail with a JavaScript type error
that did not name the key. The number `0` is accepted.

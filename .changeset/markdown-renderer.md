---
'@ship-it-ui/markdown': patch
---

Add `Markdown`, which renders a string of GitHub-flavoured Markdown with the design system's
tokens: headings, paragraphs, lists and task lists, block quotes, rules, emphasis, strikethrough,
inline code, code blocks, tables, links, images and footnotes. Pass the text as `children`; blank
text renders nothing.

It is safe to render text written by someone else. Raw HTML is shown as text; a link or image
address is kept only if it is relative or its scheme is `http`, `https`, `mailto` or `tel`; and
text nested more than 64 levels deep, or that the parser cannot read, is shown as plain text
instead of breaking the page, on the server too. `images={false}` draws each image as a link to
it, and `images={isInternalHref}` loads images from your own site only; `transformUrl(url, kind)`
rewrites or drops an address before it is checked.

Links render as `TextLink`, through the app's `LinkProvider`; links to other sites open in a new
tab. A top-level `#` heading renders at `headingLevel` (`h2` by default). A fenced code block
renders a `CodeBlock`, and `fences` lets you draw a fence of a given language yourself, or every
code block with the key `'*'`, for syntax highlighting. Tables and code blocks scroll inside named,
focusable groups; footnote ids are unique to each instance, and each link from a footnote back to its reference is
named by number ("Back to reference 1", and "Back to reference 1-2" for a second reference to the
same note), with `labels.footnoteBack` a string those numbers follow or a function given the note's
number and the reference's count; `size` sets `'md'` or `'sm'` text;
and `labels` replaces every word the component adds. It also exports the `MarkdownProps`,
`FenceProps`, `FenceRenderer`, `MarkdownLabels` and `MarkdownHeadingLevel` types.

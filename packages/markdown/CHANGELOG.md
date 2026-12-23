# @ship-it-ui/markdown

## 0.0.1

### Patch Changes

- a9b2787: Add `MarkdownField`, a textarea for writing Markdown with a "Write" tab and a "Preview" tab that
  shows the text rendered with `Markdown`. It is one form control: inside a `Field` it takes the
  field's label, hint and error, and its tab list is named after the field ("Summary write or
  preview").

  The textarea stays in the page, hidden, while Preview is shown, so its value is submitted with the
  form whichever tab is shown and what was typed is kept; when the browser finds it invalid on
  submit, Write is shown again so the browser can show its message. Every `Textarea` prop passes
  through to the textarea, and so does the `ref`. Use it controlled with `value`, or uncontrolled
  with `defaultValue`; `onValueChange` is called with the text on every change; `rows` defaults to
  8; `renderPreview` draws the preview your own way, to give `Markdown` other settings such as
  `images={false}`; and `labels` replaces the field's words. It also exports the
  `MarkdownFieldProps` and `MarkdownFieldLabels` types.

- a9b2787: `MermaidDiagram`, `mermaidFence` and `MermaidSandbox`, from `@ship-it-ui/markdown/mermaid`: draw a Mermaid diagram in the colours of the theme scope it sits in, from text you may not have written. By default each diagram is drawn in a hidden, sandboxed frame. While a diagram is drawn there, the browser blocks every request for an image, a style, a font or media made from its text, to any host; no script is made from the text, and the frame's policy loads scripts only from the site that serves it. The page receives only the SVG, which it cleans again and writes into a shadow root of the diagram's own. The frame carries its own copy of Mermaid (12.4.1, without the ELK layout), so drawing in the sandbox needs no `mermaid` installed. Whichever way it is drawn, a diagram's text cannot change a Mermaid setting, run script, or put a link, a form control, an image or an inline style in a label.

  To set the sandbox up, copy the frame's files into the app's static folder before every `dev` and `build` with the package's command, `ship-it-mermaid-frame <folder>` (`ship-it-mermaid-frame public/mermaid-frame` in `predev` and `prebuild`), and wrap the app in `<MermaidSandbox src="/mermaid-frame/frame.html">`, with the base path in front when the app has one. The frame's files are asked for with the build id in their URLs (`frame.html?v=<build id>`, `frame.js?v=<build id>`), so they can be cached, and a frame from another build is refused. A diagram with no `MermaidSandbox` above it, or whose frame is from another build, is not drawn: it shows its source and why, and `onError` gets `'setup'` with the detail `'no-provider'` or `'build-mismatch'`. A frame that does not say it is ready within 60 seconds fails the diagrams waiting for it with `'load'`, and they draw again if it says so later. `frame.js` is about 1.1 MB gzipped, loaded once with a page's first diagram. Diagrams drawn in the sandbox use the system font; an image shape is not drawn there; and `layout="elk"` fails there with `'draw'` and the detail `'elk-unavailable'`. `THIRD-PARTY-NOTICES.txt`, copied with the frame, carries the licence of every package bundled into it.

  The host page's Content-Security-Policy must allow inline styles (`style-src 'unsafe-inline'`, with no nonce or hash), as Mermaid's SVG carries a `<style>` element and `style` attributes. A policy sent with the frame's folder must allow `script-src 'self'` and `style-src 'unsafe-inline'`; one with a nonce or `'strict-dynamic'` blocks the frame, so leave the folder out of it. `frame-src 'self'` on the pages and `frame-ancestors 'self'` on the frame's folder are recommended.

  `loadMermaid` draws a diagram in the page instead, with the app's own `mermaid`, an optional peer dependency, for text the app trusts: pass `() => import('mermaid')`, defined once at module level. Some requests are made while Mermaid draws, before the drawing can be cleaned, and in the page nothing blocks them, so there a check runs before Mermaid is even loaded and refuses text that could load from another place: an image shape, a sequence diagram's `properties` or `details` statement (which can give an actor an icon), a CSS loading call (`url()`, `src()`, `image()`, `image-set()`, `cross-fade()`) that could reach another host, and `@import`. It reads the text as it is written and as Mermaid reads it, with every directive (`%%{init: …}%%`) removed, and for styles also with CSS escapes decoded (`\75rl(`). A refused diagram shows its source and the reason; `allowImages` turns the check off, for text you trust, and has no effect in the sandbox. Some harmless text is refused too, such as a method `+url(base: string): string`. The docs list it, and say what the check cannot prove: text written by others belongs in the sandbox, and drawn in the page it needs a Content-Security-Policy as well.

  Text over 50,000 characters is refused at once, with the `tooLong` label, and reported to `onError` as `'blocked'`. The drawn SVG is cleaned a second time before it enters the page, and the element it is written into is `inert`, so nothing in a label can take focus. In the sandbox each draw has a 20-second limit, and a frame that does not answer in time is replaced. In the page, diagrams waiting for Mermaid share one 20-second loading limit, each draw has its own 20-second limit, and a later diagram tries a failed download again. In forced colours a diagram keeps its own colours, its labels included.

- a9b2787: Initial release of `@ship-it-ui/markdown`, an optional package for Markdown. Its components are described in the entries that follow. The package is ES modules only, because its parser is: bundlers handle that as usual, and on Node `import` works while `require('@ship-it-ui/markdown')` needs Node 22.12 or later. It also ships the `mermaid-frame` folder, the sandboxed frame its Mermaid diagrams are drawn in, and the command `ship-it-mermaid-frame`, which copies that frame into an app's static folder. `mermaid`, an optional peer dependency, is needed only to draw diagrams in the page.
- a9b2787: Add `Markdown`, which renders a string of GitHub-flavoured Markdown with the design system's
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

- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
- Updated dependencies [a9b2787]
  - @ship-it-ui/ui@0.0.22
  - @ship-it-ui/icons@0.0.16

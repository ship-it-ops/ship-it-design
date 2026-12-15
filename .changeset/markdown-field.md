---
'@ship-it-ui/markdown': patch
---

Add `MarkdownField`, a textarea for writing Markdown with a "Write" tab and a "Preview" tab that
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

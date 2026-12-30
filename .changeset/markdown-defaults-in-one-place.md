---
'@ship-it-ui/markdown': patch
---

`MarkdownProvider` sets defaults for every `Markdown` under it, and for the preview of every `MarkdownField`: `headingLevel`, `size`, `images`, `transformUrl`, `fences` and `labels`. A prop on a `Markdown` wins over the provider, and labels are merged one by one. Providers nest: a setting the inner one leaves out comes from the outer one, and an inner `fences` replaces the outer one whole. If your app shows text written by others, set `images={false}` in the provider, so that no `Markdown` can forget it.

---
'@ship-it-ui/ui': patch
---

Behaviour change: every sortable `DataTable` header that is not sorted shows a quiet sort mark, which makes it a little wider. A sorted header shows its arrow in the same place, so sorting no longer moves the header's text or its neighbours. In a right-aligned column the mark goes before the text, so the header still ends where its numbers end. The mark is hidden from assistive technology.

`DataTable` takes three new props:

- `size="lg"` gives the table larger text and more padding. The default, `"md"`, is the look it has today. It does not change touch sizes, which come from `data-density`.
- `flush` takes the outer padding off the first and last cell of each row, so the table's text lines up with a heading above it. It follows `hideBelow`: when the first or last column is hidden, the next one that shows is flush instead.
- `sortSensitivity="base"` ignores case and accents when sorting text. The default, `"variant"`, keeps today's order.

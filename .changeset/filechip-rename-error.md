---
'@ship-it-ui/ui': patch
---

`FileChip` takes `onRename` and `error`.

- `onRename` makes the name editable in place with `InlineEdit`: double-click
  it, or focus it and press Enter. It is called with a changed, non-empty name
  when the edit is committed; Escape, an unchanged name or an empty one does
  not call it. The chip does not keep the new name: pass it back as `name`.
  The editable name still cuts off with an ellipsis, and its accessible name
  is "Rename" followed by the file name.
- `error` holds the reason an upload failed. It is shown under the size line
  in a `role="status"` element that is always mounted, so screen readers
  announce a message that arrives later, and it applies the failed styling
  whether or not `failed` is set. `failed` alone behaves as before.

Change in behaviour: the upload bar is now announced as a progress bar. Its
track has `role="progressbar"`, a value from 0 to 100 (the rounded progress),
and the name "Uploading" followed by the file name, or "Upload failed:"
followed by the file name once `failed` or `error` is set. Every chip also
renders an empty status element under the size line; it takes no space until
it holds an error.

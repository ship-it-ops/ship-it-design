---
'@ship-it-ui/ui': patch
---

`Dropzone` binds to the `Field` around it: its file input is named by the field's label followed by the drop area's title, and takes the field's hint, error and required mark. The drop area has a red border when the field has an error, or when you set `aria-invalid`.

Behaviour change: a dropped file that `accept` refuses, and every file after the first when `multiple` is false, no longer reach `onFiles`, which is not called when none is left. The new `onReject` gets them, so that an app can say why. `accept` goes by a file's name and by the type the browser reports, which can be empty, so list extensions beside MIME types.

Behaviour change: `aria-label`, `aria-labelledby`, `aria-describedby`, `aria-invalid` and `aria-required` on a `Dropzone` now go to its file input, not to the drop area. `id` still goes to the drop area.

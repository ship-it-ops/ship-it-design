---
'@ship-it-ui/ui': patch
---

`toast()` and `toast.dismiss()` raise and remove toasts from client code outside
React, such as an API client. `toast(input)` takes the same input as
`useToast().toast` and returns the toast's id; `toast.dismiss(id)` removes it.
A `ToastProvider` still shows the toast, with its `max` and its replace-by-id
behaviour: with several mounted, the most recently mounted one shows it, and a
toast raised before any provider mounts is shown when one does (the newest 20
are kept until then). Where there is no `window`, as during server rendering,
`toast()` does nothing.

`useToast()` works as before.

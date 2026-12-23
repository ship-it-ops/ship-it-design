---
'@ship-it-ui/ui': patch
---

`toast()` and `toast.dismiss()` raise and remove toasts from client code outside
React, such as an API client. `toast(input)` takes the same input as
`useToast().toast` and returns the toast's id; `toast.dismiss(id)` removes it.
A `ToastProvider` still shows the toast, with its `max` and its replace-by-id
behaviour: with several mounted, the most recently mounted one shows it, and a
toast raised before any provider mounts is shown when one does (the newest 20
are kept until then).

`toast()` is for client code. While a client component renders on the server
it does nothing. It cannot be called from server code: the package is one
client bundle, so in a Server Component, a route handler or a server action
`toast()` is a client reference, and calling it throws.

`useToast()` works as before.

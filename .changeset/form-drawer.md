---
'@ship-it-ui/ui': patch
---

`Drawer` takes a `form` prop: given the attributes of a `<form>`, it wraps
the body and the footer (not the header) in one form, so a submit button in
the footer submits the fields in the body and Enter in a field submits too.
The body still scrolls and the footer stays pinned. Without `form`, a drawer
renders exactly as before. A `Drawer`'s form does not pass its submit to a
form the drawer is rendered inside.

New `FormDrawer`: a `Drawer` that holds a form, with Cancel and a submit
button (`cancelLabel`, default `'Cancel'`; `submitLabel`, default `'Save'`) and
an optional `footerStart` slot. The submit button and Enter in a field call
`onSubmit`; the drawer always prevents the native submit and stops the event
from reaching a form it is rendered inside, so it takes no form `action`.
While `submitting`, the submit button shows a spinner and the drawer cannot be
submitted again or closed: no close button, Escape and a click outside do
nothing, and Cancel is disabled. `submitDisabled` disables the submit button.
It works controlled (`open`, `onOpenChange`) or uncontrolled (`defaultOpen`).

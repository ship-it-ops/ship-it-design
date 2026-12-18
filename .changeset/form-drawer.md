---
'@ship-it-ui/ui': patch
---

`Drawer` takes a `form` prop: given the attributes of a `<form>`, it wraps
the body and the footer (not the header) in one form, so a submit button in
the footer submits the fields in the body and Enter in a field submits too.
The body still scrolls and the footer stays pinned. Without `form`, a drawer
renders exactly as before. A `Drawer`'s form keeps its submit inside the
drawer: no bubble-phase `submit` handler outside the drawer receives the
event, whether it is on a form the drawer is rendered inside or not (an
ancestor's `onSubmit`, a listener on `document` or `window`); a handler that
must see it listens in the capture phase. The form's `onSubmit` is called for
a submit of that form only: the submit of another form inside the drawer,
such as one in a `Dialog` opened from its body, does not call it, and stops
at the drawer in the same way.

New `FormDrawer`: a `Drawer` that holds a form, with Cancel and a submit
button (`cancelLabel`, default `'Cancel'`; `submitLabel`, default `'Save'`) and
an optional `footerStart` slot. The submit button and Enter in a field call
`onSubmit`; the drawer always prevents the native submit and keeps the event
inside the drawer as above, so it takes no form `action`.
While `submitting`, the submit button shows a spinner and the drawer cannot be
submitted again or closed: no close button, Escape and a click outside do
nothing, and Cancel is disabled. The submit button keeps focus meanwhile: it is
busy and `aria-disabled`, not natively disabled, and a screen reader hears
`submittingLabel` (default "Saving your changes."). `submitDisabled` disables the submit button.
It works controlled (`open`, `onOpenChange`) or uncontrolled (`defaultOpen`).
It passes `theme` and `onCloseAutoFocus` to the `Drawer`: the drawer has no
trigger of its own, so return focus to the button that opened it from
`onCloseAutoFocus`.

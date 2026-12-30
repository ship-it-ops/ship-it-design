---
type: pattern
status: active
created: 2026-12-12
updated: 2026-12-30
summary: A new form control takes its label, hint, error and required state from the Field around it by calling useFieldControl(props, kind) and spreading controlProps last; pick the kind by how the element is named, and wrap an…
paths: [packages/ui/src/components/Field/*]
---

# A form control binds to its Field by calling useFieldControl

## The pattern

`Field` (`packages/ui/src/components/Field/Field.tsx`) publishes its id, label
id, description ids, invalid and required state on a context. A control reads
them with `useFieldControl` (`field-context.tsx`, exported from the package):

```tsx
const {
  id,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  'aria-required': ariaRequired,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  ...rest
} = props;
const { controlProps, invalid, labelled } = useFieldControl(
  {
    id,
    'aria-describedby': describedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  },
  'input',
);
return <input {...rest} {...controlProps} className={invalid ? errorTone : tone} />;
```

Rules that the twelve bound controls follow, each learned in the build or its
review (plan [[field-binding-and-form-drawer]], 2026-12-12):

- Take `id` and the five `aria-*` props out of the rest before spreading, and
  spread `controlProps` last, so nothing spread later wipes what the field set.
  `controlProps` never holds a key whose value is `undefined`: a Radix root
  that sets `aria-required` from its own `required` would lose it otherwise.
- The control's own props win: its own `aria-describedby` is joined with the
  field's, its own `aria-invalid`, `aria-required`, `aria-label` and
  `aria-labelledby` are kept.
- Kind is how the element is named. `'input'`: by the field's `<label for>`
  (inputs, and a select trigger with `role="combobox"`). `'button'`: a button
  that shows its own value (a date picker's trigger); the hook gives it
  `aria-labelledby` with the label's id, the control appends the id of the
  element showing its value, and it never gets `aria-required`. `'group'`: a
  `radiogroup`, in a `<Field group>`, which renders its label without `for`;
  a plain `role="group"` must drop `aria-required`.
- Derive the invalid look in JavaScript from the returned `invalid`, which is
  true for the field's error and for the control's own `aria-invalid`. The same
  control then looks invalid outside a `Field` too (the maintainer chose "Red
  whenever invalid" on 2026-12-12).
- A control that renders another bound control inside itself wraps the inner
  one in `FieldBoundary` (internal, not exported), or the inner one takes the
  field's id too. `PhoneInput` does this for its country `Select`.
- A control whose default accessible name is built in (`SearchInput`,
  `PhoneInput`, the date pickers) applies that default only when `labelled` is
  false.
- A control given an `id` different from the field's is left alone. A caller
  who needs a particular id gives it to the `Field` as `controlId`; the field
  bundles (`TextField` and the rest) do that with their own `id`.

## When it does not fit

A single Radio, Slider, Rating and OTP do not bind: they carry their own label or
are not single labelled controls. The plan lists them under Non-goals.

Checkbox, Switch and Dropzone bind since [[form-controls-in-a-field-and-calendar-dates]]
(2026-12-30), although they have words of their own: their name joins the field's
label with those words, so read how they do it before binding another control of
that kind.

## Related

- [[field-binding-and-form-drawer]]: the plan that introduced it
- [[component-authoring-shape]]: the general shape of a component here

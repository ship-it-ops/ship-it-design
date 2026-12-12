---
'@ship-it-ui/ui': patch
---

`RadioGroup` and `SegmentedControl` take the label, hint and error of a `Field`
given `group`. Put the group inside the field as a plain child:

```tsx
<Field group label="Plan" hint="You can change it later" error={error} required>
  <RadioGroup value={plan} onValueChange={setPlan}>
    <Radio value="monthly" label="Monthly" />
    <Radio value="yearly" label="Yearly" />
  </RadioGroup>
</Field>
```

The group is named by the field's label, described by its hint and error,
marked `aria-invalid` when the field has an error and `aria-required` when the
field is required. The group's own `aria-label`, `aria-labelledby`,
`aria-invalid` and `aria-required` win over the field's, its own
`aria-describedby` is kept ahead of the field's hint and error, and its own
`required` still marks it `aria-required` in a field that is not required. The
group takes no id from the field. In development, a group inside a `Field`
without `group` logs a warning.

Change in behaviour: a `RadioGroup` or `SegmentedControl` handed a field's
props (the render prop's `id`, `aria-describedby` and `aria-invalid`) is now
also named by the field's label, through `aria-labelledby`, unless it has an
`aria-label` or `aria-labelledby` of its own.

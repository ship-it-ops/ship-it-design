import { Field } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <Field label="Nickname" hint="A native input, given the field's props by hand.">
      {(p) => <input {...p} />}
    </Field>
  );
}

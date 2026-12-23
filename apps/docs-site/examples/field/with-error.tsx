import { Field, Input } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <Field label="Subdomain" hint="Use lowercase, no spaces." error="Subdomain already taken">
      <Input defaultValue="acme" />
    </Field>
  );
}

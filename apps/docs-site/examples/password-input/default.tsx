import { Field, PasswordInput } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <Field label="Password" hint="At least 12 characters.">
      <PasswordInput autoComplete="new-password" />
    </Field>
  );
}

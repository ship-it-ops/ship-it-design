import { Checkbox, Field, Switch } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-4">
      <Field label="Deploy on merge" hint="Deploys each merge to the main branch.">
        <Switch />
      </Field>
      <Field label="Terms" required error="Accept the terms to continue.">
        <Checkbox label="I accept the terms of service" />
      </Field>
      <Field group label="Channels">
        <Checkbox label="Email" defaultChecked />
        <Checkbox label="Text message" />
      </Field>
    </div>
  );
}

import {
  ComboboxField,
  DateField,
  NumberField,
  PasswordField,
  SelectField,
  TextareaField,
  TextField,
} from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="flex w-full max-w-[360px] flex-col gap-4">
      <TextField
        label="Service name"
        hint="Lowercase, no spaces."
        required
        defaultValue="payment-webhook"
      />
      <TextareaField label="Description" rows={2} placeholder="What the service does." />
      <NumberField label="Replicas" defaultValue={3} min={1} max={10} />
      <PasswordField label="Deploy key" error="This key has expired." autoComplete="off" />
      <SelectField
        label="Environment"
        options={['Production', 'Staging', 'Development']}
        placeholder="Choose environment"
      />
      <ComboboxField
        label="Repository"
        options={['repo:shipit-api', 'repo:shipit-web', 'repo:shipit-cli']}
        placeholder="Search repos…"
        width="100%"
      />
      <DateField label="Launch date" placeholder="Pick a date" width="100%" />
    </div>
  );
}

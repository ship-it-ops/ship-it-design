'use client';

import {
  Combobox,
  DatePicker,
  Field,
  Input,
  NumberInput,
  PasswordInput,
  PhoneInput,
  SearchInput,
  Select,
  Switch,
  Textarea,
} from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [showErrors, setShowErrors] = useState(false);
  const error = (message: string) => (showErrors ? message : undefined);

  return (
    <div className="flex w-full max-w-[640px] flex-col gap-4">
      <Switch label="Show errors" checked={showErrors} onCheckedChange={setShowErrors} />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Name" hint="Shown on your profile." error={error('Enter a name.')}>
          <Input placeholder="Ada Lovelace" />
        </Field>
        <Field label="Bio" hint="A sentence or two." error={error('Keep it under 160 characters.')}>
          <Textarea rows={2} placeholder="Builds payment services." />
        </Field>
        <Field
          label="Search"
          hint="Services and their owners."
          error={error('Type at least two letters.')}
        >
          <SearchInput placeholder="Search…" width="100%" />
        </Field>
        <Field label="Replicas" hint="From 1 to 10." error={error('At most 10 replicas.')}>
          <NumberInput defaultValue={3} min={1} max={10} />
        </Field>
        <Field label="Password" hint="At least 12 characters." error={error('Too short.')}>
          <PasswordInput autoComplete="new-password" />
        </Field>
        <Field
          label="Environment"
          hint="Where the next deploy goes."
          error={error('Choose an environment.')}
        >
          <Select
            options={['Production', 'Staging', 'Development']}
            placeholder="Choose environment"
          />
        </Field>
        <Field label="Repository" hint="Type to filter." error={error('No such repository.')}>
          <Combobox
            options={['repo:shipit-api', 'repo:shipit-web', 'repo:shipit-cli']}
            placeholder="Search repos…"
            width="100%"
          />
        </Field>
        <Field
          label="Release date"
          hint="The day it goes live."
          error={error('Pick a date after today.')}
        >
          <DatePicker placeholder="Pick a date" width="100%" />
        </Field>
        <Field label="Phone" hint="For on-call alerts." error={error('Enter a full number.')}>
          <PhoneInput />
        </Field>
      </div>
    </div>
  );
}

'use client';

import { Button, Combobox } from '@ship-it-ui/ui';
import { useState, type FormEvent, type KeyboardEvent } from 'react';

const teams = [
  { value: 'alpha', label: 'Alpha team' },
  { value: 'beta', label: 'Beta team' },
  { value: 'gamma', label: 'Gamma team' },
];

export default function Example() {
  const [submitted, setSubmitted] = useState<string>();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitted(String(new FormData(event.currentTarget).get('team')));
  };

  // Ctrl+S or Cmd+S saves while the box still has focus.
  const handleKeyDown = (event: KeyboardEvent<HTMLFormElement>) => {
    if (event.key !== 's' || !(event.ctrlKey || event.metaKey)) return;
    event.preventDefault();
    event.currentTarget.requestSubmit();
  };

  return (
    <form
      aria-label="Owner"
      onSubmit={handleSubmit}
      onKeyDown={handleKeyDown}
      className="flex flex-col items-start gap-3"
    >
      <Combobox aria-label="Team" name="team" placeholder="Search teams…" options={teams} />
      <Button type="submit">Save</Button>
      <p className="text-text-dim text-body-sm">
        Submitted: {submitted === undefined ? 'nothing yet' : JSON.stringify(submitted)}
      </p>
    </form>
  );
}

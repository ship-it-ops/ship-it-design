'use client';

import { Combobox } from '@ship-it-ui/ui';
import { useRef, useState, type FormEvent } from 'react';

const priorities = [
  { value: 'low', label: 'Low' },
  { value: 'normal', label: 'Normal' },
  { value: 'high', label: 'High' },
];

export default function Example() {
  const formRef = useRef<HTMLFormElement>(null);
  const [priority, setPriority] = useState('low');
  const [saved, setSaved] = useState<string[]>([]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const value = String(new FormData(event.currentTarget).get('priority'));
    setSaved((previous) => [...previous, value]);
  };

  return (
    <form
      ref={formRef}
      aria-label="Ticket"
      onSubmit={handleSubmit}
      className="flex flex-col items-start gap-3"
    >
      <Combobox
        aria-label="Priority"
        name="priority"
        options={priorities}
        value={priority}
        onValueChange={(next) => {
          setPriority(next);
          formRef.current?.requestSubmit();
        }}
      />
      <p className="text-text-dim text-body-sm">Saved: {JSON.stringify(saved)}</p>
    </form>
  );
}

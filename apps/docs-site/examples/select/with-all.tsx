'use client';

import { Select } from '@ship-it-ui/ui';
import { useState } from 'react';

const statuses = [
  { value: '', label: 'All statuses' },
  { value: 'running', label: 'Running' },
  { value: 'paused', label: 'Paused' },
  { value: 'failed', label: 'Failed' },
];

export default function Example() {
  const [status, setStatus] = useState('');
  return (
    <div className="flex w-56 flex-col gap-2">
      <Select aria-label="Status" options={statuses} value={status} onValueChange={setStatus} />
      <p className="text-text-dim text-body-sm">Value: {JSON.stringify(status)}</p>
    </div>
  );
}

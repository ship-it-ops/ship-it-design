'use client';

import { Button, Combobox } from '@ship-it-ui/ui';
import { useState } from 'react';

const plans = [
  { value: 'alpha', label: 'Alpha plan' },
  { value: 'beta', label: 'Beta plan' },
  { value: 'gamma', label: 'Gamma plan' },
  { value: 'delta', label: 'Delta plan' },
  { value: 'unit', label: 'Unit plan' },
];

export default function Example() {
  const [value, setValue] = useState('beta');
  return (
    <div className="flex flex-col gap-3">
      <Combobox aria-label="Plan" options={plans} value={value} onValueChange={setValue} />
      <div className="flex gap-2">
        <Button variant="secondary" size="sm" onClick={() => setValue('gamma')}>
          Choose Gamma
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setValue('')}>
          Clear
        </Button>
      </div>
      <p className="text-text-dim text-body-sm">Value: {JSON.stringify(value)}</p>
    </div>
  );
}

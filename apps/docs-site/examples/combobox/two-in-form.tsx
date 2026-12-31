'use client';

import { Button, Combobox } from '@ship-it-ui/ui';
import { useState, type FormEvent } from 'react';

const plans = [
  { value: 'free', label: 'Free' },
  { value: 'pro', label: 'Pro' },
];
const regions = [
  { value: 'eu', label: 'Europe' },
  { value: 'us', label: 'United States' },
];

export default function Example() {
  const [order, setOrder] = useState({ plan: '', region: '' });
  const [submitted, setSubmitted] = useState<string>();

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setSubmitted(`plan "${data.get('plan')}", region "${data.get('region')}"`);
  };

  return (
    <form aria-label="Order" onSubmit={handleSubmit} className="flex flex-col items-start gap-3">
      <Combobox
        aria-label="Order plan"
        name="plan"
        options={plans}
        value={order.plan}
        onValueChange={(plan) => setOrder({ ...order, plan })}
        defaultQuery="Pro"
      />
      <Combobox
        aria-label="Order region"
        name="region"
        options={regions}
        value={order.region}
        onValueChange={(region) => setOrder({ ...order, region })}
        defaultQuery="Europe"
      />
      <Button type="submit">Save</Button>
      <p className="text-text-dim text-body-sm">Submitted: {submitted ?? 'nothing yet'}</p>
    </form>
  );
}

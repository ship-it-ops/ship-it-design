'use client';

import { DataState, SegmentedControl } from '@ship-it-ui/ui';
import { useEffect, useState } from 'react';

type Status = 'loading' | 'error' | 'empty' | 'ready';

interface Service {
  name: string;
  owner: string;
}

const services: ReadonlyArray<Service> = [
  { name: 'checkout-api', owner: 'Payments' },
  { name: 'search-indexer', owner: 'Discovery' },
  { name: 'auth-gateway', owner: 'Identity' },
];

const failure = new Error('The service catalogue did not answer.');

export default function Example() {
  const [status, setStatus] = useState<Status>('loading');
  const [retrying, setRetrying] = useState(false);

  // Stands in for a request. The error stays shown while the retry runs, so
  // the focused Retry button stays in place; then the data arrives.
  useEffect(() => {
    if (!retrying) return;
    const timer = setTimeout(() => {
      setRetrying(false);
      setStatus('ready');
    }, 1000);
    return () => clearTimeout(timer);
  }, [retrying]);

  // `rows` is undefined until the data has arrived.
  const rows = status === 'ready' ? services : status === 'empty' ? [] : undefined;

  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl
        aria-label="State of the data"
        className="self-start"
        options={[
          { value: 'loading', label: 'Loading' },
          { value: 'error', label: 'Error' },
          { value: 'empty', label: 'Empty' },
          { value: 'ready', label: 'Ready' },
        ]}
        value={status}
        onValueChange={(value) => {
          setRetrying(false);
          setStatus(value as Status);
        }}
      />
      <DataState
        loading={status === 'loading'}
        error={status === 'error' ? failure : undefined}
        empty={status === 'empty'}
        onRetry={() => setRetrying(true)}
        retrying={retrying}
        emptyLabel="No services yet"
      >
        {() => (
          <ul className="border-border bg-panel divide-border rounded-base divide-y border">
            {rows!.map((service) => (
              <li key={service.name} className="flex items-center justify-between px-3 py-2">
                <span className="text-body font-medium">{service.name}</span>
                <span className="text-text-muted text-body-sm">{service.owner}</span>
              </li>
            ))}
          </ul>
        )}
      </DataState>
    </div>
  );
}

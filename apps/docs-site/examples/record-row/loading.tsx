'use client';

import { Avatar, Badge, DataState, RecordRow, SegmentedControl, Skeleton } from '@ship-it-ui/ui';
import { useState } from 'react';

type Status = 'loading' | 'ready';

interface Service {
  id: string;
  name: string;
  owner: string;
  deployed: string;
}

const services: ReadonlyArray<Service> = [
  { id: 's1', name: 'payment-webhook-v2', owner: 'Payments', deployed: '2h ago' },
  { id: 's2', name: 'ledger-core', owner: 'Payments', deployed: '1d ago' },
  { id: 's3', name: 'notify-dispatch', owner: 'Platform', deployed: '3d ago' },
];

const listClassName =
  'border-border m-0 list-none divide-y divide-border overflow-hidden rounded-[var(--card-radius)] border p-0';

// Placeholder rows in the same kind of list, hidden from assistive technology:
// DataState announces the loading, so the placeholders say nothing.
const placeholder = (
  <ul aria-hidden="true" className={listClassName}>
    {['p1', 'p2', 'p3'].map((key) => (
      <li key={key} className="flex items-center gap-3 px-3 py-2">
        <Skeleton shape="circle" height={24} />
        <div className="flex min-w-0 flex-1 flex-col gap-[6px]">
          <Skeleton width="40%" height={14} />
          <Skeleton width="25%" height={12} />
        </div>
      </li>
    ))}
  </ul>
);

export default function Example() {
  // The switch stands in for a real fetch.
  const [status, setStatus] = useState<Status>('loading');

  return (
    <div className="flex w-full flex-col gap-3">
      <SegmentedControl
        aria-label="State of the data"
        className="self-start"
        size="sm"
        options={[
          { value: 'loading', label: 'Loading' },
          { value: 'ready', label: 'Ready' },
        ]}
        value={status}
        onValueChange={(value) => setStatus(value as Status)}
      />
      <DataState
        loading={status === 'loading'}
        loadingLabel="Loading services"
        loadingState={placeholder}
      >
        <ul className={listClassName}>
          {services.map((service) => (
            <li key={service.id}>
              <RecordRow
                title={service.name}
                subtitle={service.owner}
                media={<Avatar name={service.name} size="sm" />}
                status={
                  <Badge variant="ok" size="sm" dot>
                    Healthy
                  </Badge>
                }
                meta={service.deployed}
              />
            </li>
          ))}
        </ul>
      </DataState>
    </div>
  );
}

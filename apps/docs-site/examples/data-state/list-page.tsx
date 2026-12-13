'use client';

import {
  BackLink,
  Button,
  DataState,
  DataTable,
  EmptyState,
  PageContainer,
  PageHeader,
  SegmentedControl,
  type DataTableColumn,
} from '@ship-it-ui/ui';
import { useEffect, useId, useState } from 'react';

type Status = 'loading' | 'error' | 'empty' | 'ready';

interface Service {
  name: string;
  owner: string;
  runtime: string;
}

const services: ReadonlyArray<Service> = [
  { name: 'checkout-api', owner: 'Payments', runtime: 'node 20' },
  { name: 'search-indexer', owner: 'Discovery', runtime: 'go 1.22' },
  { name: 'auth-gateway', owner: 'Identity', runtime: 'rust' },
  { name: 'notify-dispatch', owner: 'Platform', runtime: 'node 20' },
];

const noServices: ReadonlyArray<Service> = [];

const columns: ReadonlyArray<DataTableColumn<Service>> = [
  {
    key: 'name',
    header: 'Name',
    accessor: (r) => r.name,
    cell: (r) => <span className="font-mono">{r.name}</span>,
  },
  {
    key: 'owner',
    header: 'Owner',
    accessor: (r) => r.owner,
    cell: (r) => <span className="text-text-muted">{r.owner}</span>,
  },
  {
    key: 'runtime',
    header: 'Runtime',
    accessor: (r) => r.runtime,
    cell: (r) => <span className="text-text-muted font-mono">{r.runtime}</span>,
  },
];

const failure = new Error('The service catalogue did not answer.');

export default function Example() {
  const simulateId = useId();
  // The switch stands in for a real fetch.
  const [state, setState] = useState<Status>('loading');
  // The error is held here, so it stays set while a retry runs and the
  // focused Retry button stays in place.
  const [error, setError] = useState<Error | null>(null);
  const [retrying, setRetrying] = useState(false);

  // Stands in for the retried request: a second later the data arrives.
  useEffect(() => {
    if (!retrying) return;
    const timer = setTimeout(() => {
      setRetrying(false);
      setError(null);
      setState('ready');
    }, 1000);
    return () => clearTimeout(timer);
  }, [retrying]);

  // One table for every state but the error. DataState is given this same
  // element as its loading state, its empty state and its content, so React
  // keeps the table mounted: its header, sort order and selection stay, and it
  // draws its own placeholder rows and empty state while DataState announces
  // them.
  const table = (
    <DataTable
      caption="Services"
      data={state === 'ready' ? services : noServices}
      columns={columns}
      rowKey={(r) => r.name}
      selectable
      loading={state === 'loading'}
      emptyState={
        <EmptyState
          title="No services yet"
          description="A service shows here once it is registered."
        />
      }
    />
  );

  return (
    <div className="border-border bg-bg rounded-base w-full border">
      <PageContainer>
        <PageHeader
          backLink={<BackLink href="#">Back to workspace</BackLink>}
          title="Services"
          description="Every service in the workspace, with its owner and its runtime."
          actions={<Button>New service</Button>}
        />
        <div className="flex items-center gap-2">
          <span id={simulateId} className="text-text-muted text-body-sm">
            Simulate
          </span>
          <SegmentedControl
            aria-labelledby={simulateId}
            size="sm"
            options={[
              { value: 'loading', label: 'Loading' },
              { value: 'error', label: 'Error' },
              { value: 'empty', label: 'Empty' },
              { value: 'ready', label: 'Ready' },
            ]}
            value={state}
            onValueChange={(value) => {
              setRetrying(false);
              setError(value === 'error' ? failure : null);
              setState(value as Status);
            }}
          />
        </div>
        <DataState
          loading={state === 'loading'}
          empty={state === 'empty'}
          emptyLabel="No services yet"
          error={error}
          onRetry={() => setRetrying(true)}
          retrying={retrying}
          loadingState={table}
          emptyState={table}
        >
          {table}
        </DataState>
      </PageContainer>
    </div>
  );
}

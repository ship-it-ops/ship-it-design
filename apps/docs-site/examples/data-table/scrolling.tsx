'use client';

import { DataTable, type DataTableColumn } from '@ship-it-ui/ui';

interface Service {
  id: string;
  name: string;
  owner: string;
  runtime: string;
  region: string;
  tier: string;
  version: string;
  deploys: string;
  latency: string;
  errors: string;
  uptime: string;
}

const services: Service[] = [
  {
    id: 's1',
    name: 'payment-webhook-v2',
    owner: 'Payments',
    runtime: 'node 20',
    region: 'us-east-1',
    tier: 'Critical',
    version: '2.14.0',
    deploys: '2.3',
    latency: '84 ms',
    errors: '0.02%',
    uptime: '99.99%',
  },
  {
    id: 's2',
    name: 'ledger-core',
    owner: 'Payments',
    runtime: 'go 1.22',
    region: 'us-east-1',
    tier: 'Critical',
    version: '5.1.3',
    deploys: '0.8',
    latency: '31 ms',
    errors: '0.01%',
    uptime: '99.99%',
  },
  {
    id: 's3',
    name: 'notify-dispatch',
    owner: 'Platform',
    runtime: 'node 20',
    region: 'eu-west-1',
    tier: 'Standard',
    version: '1.9.2',
    deploys: '4.1',
    latency: '120 ms',
    errors: '0.31%',
    uptime: '99.92%',
  },
];

// No column sorts and no cell holds a control, so the box itself takes focus.
const detailColumns: DataTableColumn<Service>[] = [
  { key: 'name', header: 'Name', cell: (r) => <span className="font-mono">{r.name}</span> },
  { key: 'owner', header: 'Owner', cell: (r) => r.owner },
  { key: 'runtime', header: 'Runtime', cell: (r) => r.runtime },
  { key: 'region', header: 'Region', cell: (r) => r.region },
  { key: 'tier', header: 'Tier', cell: (r) => r.tier },
  { key: 'version', header: 'Version', cell: (r) => r.version },
  { key: 'deploys', header: 'Deploys/d', cell: (r) => r.deploys, align: 'right' },
  { key: 'latency', header: 'Latency', cell: (r) => r.latency, align: 'right' },
  { key: 'errors', header: 'Errors', cell: (r) => r.errors, align: 'right' },
  { key: 'uptime', header: 'Uptime', cell: (r) => r.uptime, align: 'right' },
];

// The sort buttons take focus, so the box needs no Tab stop of its own.
const sortableColumns: DataTableColumn<Service>[] = [
  { key: 'name', header: 'Name', accessor: (r) => r.name },
  { key: 'owner', header: 'Owner', accessor: (r) => r.owner },
  { key: 'region', header: 'Region', accessor: (r) => r.region },
  { key: 'tier', header: 'Tier', accessor: (r) => r.tier },
  { key: 'version', header: 'Version', accessor: (r) => r.version },
];

export default function Example() {
  return (
    <div className="grid w-full min-w-0 gap-6">
      <DataTable
        caption="Service details"
        data={services}
        columns={detailColumns}
        rowKey={(r) => r.id}
        overflow="scroll"
        className="min-w-[80rem]"
      />
      <DataTable
        caption="Service versions"
        data={services}
        columns={sortableColumns}
        rowKey={(r) => r.id}
        overflow="scroll"
        className="min-w-[48rem]"
      />
    </div>
  );
}

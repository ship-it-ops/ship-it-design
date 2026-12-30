'use client';

import { DataTable, type DataTableColumn } from '@ship-it-ui/ui';

interface Service {
  id: string;
  name: string;
  owner: string;
  deploys: number;
  errors: number;
}

const names = [
  'payment-webhook-v2',
  'ledger-core',
  'notify-dispatch',
  'auth-edge',
  'search-index',
  'report-export',
  'image-resize',
  'session-store',
  'audit-log',
  'rate-limiter',
];

const services: Service[] = names.map((name, index) => ({
  id: `s${index + 1}`,
  name,
  owner: index % 2 === 0 ? 'Payments' : 'Platform',
  deploys: (index * 7) % 12,
  errors: (index * 5) % 9,
}));

const columns: DataTableColumn<Service>[] = [
  { key: 'name', header: 'Name', accessor: (r) => r.name },
  { key: 'owner', header: 'Owner', accessor: (r) => r.owner },
  { key: 'deploys', header: 'Deploys/d', accessor: (r) => r.deploys, align: 'right' },
  { key: 'errors', header: 'Errors', accessor: (r) => r.errors, align: 'right' },
];

export default function Example() {
  return (
    <div data-density="touch" className="w-full min-w-0">
      <DataTable
        caption="Services at touch density"
        data={services}
        columns={columns}
        rowKey={(r) => r.id}
        rowHref={(r) => `#${r.id}`}
        selectable
        stickyHeader
        overflow="scroll"
        className="min-w-[40rem]"
        scrollerClassName="max-h-[320px]"
      />
    </div>
  );
}

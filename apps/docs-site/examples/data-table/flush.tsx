'use client';

import { DataTable, type DataTableColumn } from '@ship-it-ui/ui';

interface Incident {
  id: string;
  title: string;
  service: string;
  minutes: number;
}

const incidents: Incident[] = [
  { id: 'INC-204', title: 'Webhook retries', service: 'payments', minutes: 42 },
  { id: 'INC-198', title: 'Slow ledger reads', service: 'ledger', minutes: 18 },
  { id: 'INC-187', title: 'Missed alerts', service: 'notify', minutes: 7 },
];

const columns: DataTableColumn<Incident>[] = [
  { key: 'id', header: 'Id', accessor: (r) => r.id, hideBelow: 'md' },
  { key: 'title', header: 'Title', accessor: (r) => r.title },
  { key: 'service', header: 'Service', accessor: (r) => r.service, hideBelow: 'md' },
  { key: 'minutes', header: 'Minutes', accessor: (r) => r.minutes, align: 'right' },
];

export default function Example() {
  return (
    <section className="grid w-full min-w-0 gap-3">
      <h3 className="text-title-sm font-medium">Recent incidents</h3>
      <DataTable
        caption="Incidents"
        data={incidents}
        columns={columns}
        rowKey={(r) => r.id}
        flush
      />
    </section>
  );
}

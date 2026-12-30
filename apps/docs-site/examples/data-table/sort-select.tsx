'use client';

import { DataTable, type DataTableColumn } from '@ship-it-ui/ui';

interface Release {
  id: string;
  service: string;
  changes: number;
  /** An ISO date, which sorts by time as text. */
  released: string;
}

const releases: Release[] = [
  { id: 'r1', service: 'ledger-core', changes: 12, released: '2026-03-14' },
  { id: 'r2', service: 'auth-edge', changes: 3, released: '2026-05-02' },
  { id: 'r3', service: 'notify-dispatch', changes: 27, released: '2026-01-20' },
  { id: 'r4', service: 'payment-webhook-v2', changes: 8, released: '2026-04-09' },
];

const columns: DataTableColumn<Release>[] = [
  {
    key: 'service',
    header: 'Service',
    accessor: (r) => r.service,
    cell: (r) => <span className="font-mono">{r.service}</span>,
  },
  {
    key: 'changes',
    // The header is not a string, so `label` names the column in the select.
    header: <abbr title="Number of changes">Chg</abbr>,
    label: 'Number of changes',
    accessor: (r) => r.changes,
    align: 'right',
  },
  {
    key: 'released',
    header: 'Released',
    accessor: (r) => r.released,
    hideBelow: 'md',
    sortLabels: { asc: 'Oldest first', desc: 'Newest first' },
  },
];

export default function Example() {
  return (
    <DataTable
      caption="Releases"
      data={releases}
      columns={columns}
      rowKey={(r) => r.id}
      sortSelect
    />
  );
}

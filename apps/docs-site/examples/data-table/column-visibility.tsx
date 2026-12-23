'use client';

import {
  Button,
  DataTable,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
  MenuCheckboxItem,
  StatusDot,
  type DataTableColumn,
  type DataTableSort,
} from '@ship-it-ui/ui';
import { useState } from 'react';

interface Service {
  id: string;
  name: string;
  owner: string;
  runtime: string;
  deploys: number;
  status: 'ok' | 'warn' | 'err' | 'off';
}

const services: Service[] = [
  {
    id: 's1',
    name: 'payment-webhook-v2',
    owner: 'Payments',
    runtime: 'node 20',
    deploys: 2.3,
    status: 'ok',
  },
  {
    id: 's2',
    name: 'ledger-core',
    owner: 'Payments',
    runtime: 'go 1.22',
    deploys: 0.8,
    status: 'ok',
  },
  {
    id: 's3',
    name: 'notify-dispatch',
    owner: 'Platform',
    runtime: 'node 20',
    deploys: 4.1,
    status: 'warn',
  },
  { id: 's4', name: 'auth-edge', owner: 'Platform', runtime: 'rust', deploys: 0.2, status: 'ok' },
  { id: 's5', name: 'legacy-wh', owner: 'Payments', runtime: 'node 16', deploys: 0, status: 'off' },
];

// Every column the table can show, in the order it shows them.
const columns: DataTableColumn<Service>[] = [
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
  {
    key: 'deploys',
    header: 'Deploys/d',
    accessor: (r) => r.deploys,
    align: 'right',
    cell: (r) => (
      <span className="font-mono tabular-nums">{r.deploys === 0 ? '—' : r.deploys.toFixed(1)}</span>
    ),
  },
  {
    key: 'status',
    header: 'Status',
    cell: (r) => <StatusDot state={r.status} />,
  },
];

// Rule 1: one column is pinned. The identifying column is always shown and is
// not in the menu, so the table never has zero columns, and row links, when a
// table has them, stay in this column. Disabling the last checked item instead
// would not do: a disabled menu item cannot take focus, so a keyboard user
// never reaches it to learn why it will not toggle.
const PINNED_KEY = 'name';

// Rule 3: the menu's labels are strings. A column's `header` can be any node,
// so the menu reads its labels from this list, kept beside the columns.
const toggleable: ReadonlyArray<{ key: string; label: string }> = [
  { key: 'owner', label: 'Owner' },
  { key: 'runtime', label: 'Runtime' },
  { key: 'deploys', label: 'Deploys/d' },
  { key: 'status', label: 'Status' },
];

export default function Example() {
  const [visible, setVisible] = useState<ReadonlySet<string>>(
    () => new Set(toggleable.map((column) => column.key)),
  );
  // Rule 4: the sort is controlled. The table keeps sorting by a key after its
  // column is gone: the rows fall back to data order, but the sort comes back
  // with the column. Holding the sort here lets the menu clear it.
  const [sort, setSort] = useState<DataTableSort | null>({ key: 'deploys', direction: 'desc' });

  // Rule 3, continued: filter the full list, so the shown columns keep their order.
  const shownColumns = columns.filter(
    (column) => column.key === PINNED_KEY || visible.has(column.key),
  );

  const setColumnShown = (key: string, shown: boolean) => {
    setVisible((current) => {
      const next = new Set(current);
      if (shown) next.add(key);
      else next.delete(key);
      return next;
    });
    // Rule 4, continued: hiding the sorted column sets the sort to none.
    if (!shown) setSort((current) => (current?.key === key ? null : current));
  };

  return (
    <div className="flex w-full flex-col items-end gap-3">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="secondary" size="sm" trailing={<span aria-hidden="true">▾</span>}>
            Columns
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {toggleable.map((column) => (
            <MenuCheckboxItem
              key={column.key}
              checked={visible.has(column.key)}
              onCheckedChange={(checked) => setColumnShown(column.key, checked)}
              // Rule 2: the menu stays open, so several columns can be toggled in one visit.
              onSelect={(event) => event.preventDefault()}
            >
              {column.label}
            </MenuCheckboxItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      <div className="rounded-base border-border bg-panel w-full overflow-hidden border">
        <DataTable
          data={services}
          columns={shownColumns}
          rowKey={(r) => r.id}
          sort={sort}
          onSortChange={setSort}
        />
      </div>
    </div>
  );
}

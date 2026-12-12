'use client';

import {
  DataTable,
  LinkProvider,
  StatusDot,
  type DataTableColumn,
  type LinkComponentProps,
} from '@ship-it-ui/ui';
import { createContext, forwardRef, useContext, useState } from 'react';

interface Service {
  id: string;
  name: string;
  owner: string;
  deploys: number;
  status: 'ok' | 'warn' | 'err' | 'off';
}

const services: Service[] = [
  { id: 's1', name: 'payment-webhook-v2', owner: 'Payments', deploys: 2.3, status: 'ok' },
  { id: 's2', name: 'ledger-core', owner: 'Payments', deploys: 0.8, status: 'ok' },
  { id: 's3', name: 'notify-dispatch', owner: 'Platform', deploys: 4.1, status: 'warn' },
  { id: 's4', name: 'legacy-wh', owner: 'Payments', deploys: 0, status: 'off' },
];

// The first column is a status dot, not text, so `rowLinkColumn` puts the
// links in the Name column.
const columns: DataTableColumn<Service>[] = [
  { key: 'status', header: 'Status', cell: (r) => <StatusDot state={r.status} /> },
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
    hideBelow: 'md',
    cell: (r) => <span className="text-text-muted">{r.owner}</span>,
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
];

// Stands in for an app's router link, so the preview shows the address a row
// opens instead of leaving the page. An app defines its own adapter once, at
// module scope, and wraps the whole app in `LinkProvider`.
const OpenContext = createContext<(href: string) => void>(() => {});

const PreviewLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function PreviewLink(
  { href, onClick, children, ...props },
  ref,
) {
  const open = useContext(OpenContext);
  return (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        // Like a router link, leave a modified click to the browser.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(href);
      }}
    >
      {children}
    </a>
  );
});

export default function Example() {
  const [opened, setOpened] = useState<string | null>(null);
  return (
    <OpenContext.Provider value={setOpened}>
      <LinkProvider component={PreviewLink}>
        <div className="flex flex-col gap-3">
          <div className="rounded-base border-border bg-panel overflow-hidden border">
            <DataTable
              data={services}
              columns={columns}
              rowKey={(r) => r.id}
              // The retired service has no page, so its row is an ordinary row.
              rowHref={(r) => (r.status === 'off' ? undefined : `/services/${r.id}`)}
              rowLinkColumn="name"
              selectable
            />
          </div>
          <p role="status" className="text-body-sm text-text-muted">
            {opened ? `Opened ${opened}` : 'Click a row, or Tab to a service name and press Enter.'}
          </p>
        </div>
      </LinkProvider>
    </OpenContext.Provider>
  );
}

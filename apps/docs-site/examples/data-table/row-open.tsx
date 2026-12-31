'use client';

import { DataTable, Drawer, type DataTableColumn } from '@ship-it-ui/ui';
import { useState } from 'react';

interface Service {
  id: string;
  name: string;
  owner: string;
  deploys: number;
}

const services: Service[] = [
  { id: 's1', name: 'payment-webhook-v2', owner: 'Payments', deploys: 2.3 },
  { id: 's2', name: 'ledger-core', owner: 'Payments', deploys: 0.8 },
  { id: 's3', name: 'notify-dispatch', owner: 'Platform', deploys: 4.1 },
];

const columns: DataTableColumn<Service>[] = [
  { key: 'name', header: 'Name', accessor: (r) => r.name },
  { key: 'owner', header: 'Owner', accessor: (r) => r.owner },
  { key: 'deploys', header: 'Deploys/d', accessor: (r) => r.deploys, align: 'right' },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  // Kept when the drawer closes, so its content does not go before it does.
  const [service, setService] = useState<Service | null>(null);
  return (
    <>
      <div className="rounded-base border-border bg-panel overflow-hidden border">
        <DataTable
          data={services}
          columns={columns}
          rowKey={(r) => r.id}
          onRowOpen={(row) => {
            setService(row);
            setOpen(true);
          }}
          caption="Services"
          selectable
        />
      </div>
      <Drawer open={open} onOpenChange={setOpen} title={service?.name}>
        <p className="text-body text-text-muted">
          {service && `Owned by ${service.owner}, with ${service.deploys} deploys a day.`}
        </p>
      </Drawer>
    </>
  );
}

'use client';

import { Button, Combobox, Drawer } from '@ship-it-ui/ui';
import { useState } from 'react';

const people = Array.from(
  { length: 30 },
  (_, index) => `Person ${String(index + 1).padStart(2, '0')}`,
);

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open drawer with a combobox
      </Button>
      <Drawer open={open} onOpenChange={setOpen} title="Assign">
        {/* The field sits at the foot of the drawer, where there is no room for a list below it. */}
        <div className="flex min-h-full flex-col justify-between gap-3">
          <p className="text-text-muted text-body-sm">
            The assignee is told about every change to this service.
          </p>
          <Combobox
            aria-label="Assignee"
            placeholder="Search people…"
            options={people}
            width="100%"
          />
        </div>
      </Drawer>
    </>
  );
}

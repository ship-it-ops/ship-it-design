'use client';

import { Button, Drawer } from '@ship-it-ui/ui';
import { useState } from 'react';

const NUMBERS = Array.from({ length: 30 }, (_, index) => index + 1);

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open long drawer
      </Button>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Service guide"
        footer={<Button onClick={() => setOpen(false)}>Done</Button>}
      >
        <div className="text-body flex flex-col gap-[12px]">
          {NUMBERS.map((number) => (
            <p key={number}>
              Rule {number} says how a service is named, who owns it, and what its owners agree to
              before it takes traffic.
            </p>
          ))}
        </div>
      </Drawer>
    </>
  );
}

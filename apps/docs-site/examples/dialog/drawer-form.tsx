'use client';

import { Button, Drawer, Field, Input } from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Edit service
      </Button>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        side="right"
        title="Edit service"
        description="Changes apply on the next deploy."
        dismissible={false}
        footer={
          <>
            <Button variant="ghost" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </>
        }
      >
        <div className="flex flex-col gap-[16px]">
          <Field label="Service name">
            {(p) => <Input defaultValue="payment-webhook" {...p} />}
          </Field>
          <Field label="Owner" hint="A team or a person.">
            {(p) => <Input placeholder="platform-team" {...p} />}
          </Field>
        </div>
      </Drawer>
    </>
  );
}

'use client';

import { Button, Drawer } from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open review drawer
      </Button>
      <Drawer
        open={open}
        onOpenChange={setOpen}
        title="Review"
        footer={
          <>
            <Button variant="ghost" onClick={close}>
              Mark as done
            </Button>
            <Button variant="ghost" onClick={close}>
              Send back to author
            </Button>
            <Button onClick={close}>Approve</Button>
            <Button variant="secondary" onClick={close}>
              Save changes
            </Button>
            <Button variant="secondary" onClick={close}>
              Assign reviewer
            </Button>
            <Button variant="secondary" onClick={close}>
              Archive
            </Button>
          </>
        }
      >
        <p className="text-text-muted text-body">Choose what happens to this change next.</p>
      </Drawer>
    </>
  );
}

'use client';

import { Button, Dialog } from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [lockedOpen, setLockedOpen] = useState(false);
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" onClick={() => setDetailsOpen(true)}>
        Open with close button
      </Button>
      <Dialog
        open={detailsOpen}
        onOpenChange={setDetailsOpen}
        closeButton
        title="Deploy details"
        description="payment-webhook was deployed to production 12 minutes ago from main."
      />

      <Button variant="secondary" onClick={() => setLockedOpen(true)}>
        Open non-dismissible
      </Button>
      <Dialog
        open={lockedOpen}
        onOpenChange={setLockedOpen}
        dismissible={false}
        title="Rotate the signing key?"
        description="Escape and a click outside do nothing here. Choose an answer to close it."
        footer={
          <>
            <Button variant="ghost" onClick={() => setLockedOpen(false)}>
              Keep current key
            </Button>
            <Button onClick={() => setLockedOpen(false)}>Rotate</Button>
          </>
        }
      />
    </div>
  );
}

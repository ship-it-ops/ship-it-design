'use client';

import { AlertDialog, AlertDialogAction, AlertDialogCancel, Button } from '@ship-it-ui/ui';
import { useState } from 'react';

const DESCRIPTION = Array.from(
  { length: 60 },
  () =>
    'Deleting the workspace removes its services, owners and deploy history, and it cannot be undone.',
).join(' ');

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="destructive" onClick={() => setOpen(true)}>
        Open long alert
      </Button>
      <AlertDialog
        open={open}
        onOpenChange={setOpen}
        title="Delete workspace?"
        description={DESCRIPTION}
        footer={
          <>
            <AlertDialogCancel asChild>
              <Button variant="ghost">Cancel</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button variant="destructive">Delete</Button>
            </AlertDialogAction>
          </>
        }
      />
    </>
  );
}

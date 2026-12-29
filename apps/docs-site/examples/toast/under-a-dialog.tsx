'use client';

import { Button, Dialog, ToastProvider, useToast } from '@ship-it-ui/ui';
import { useState } from 'react';

function ToastAndDialog() {
  const { toast } = useToast();
  const [undoCount, setUndoCount] = useState(0);
  const [open, setOpen] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        variant="secondary"
        onClick={() =>
          toast({
            title: 'Saved',
            duration: 60000,
            action: (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setUndoCount((count) => count + 1)}
              >
                Undo
              </Button>
            ),
          })
        }
      >
        Raise toast
      </Button>
      <Button variant="secondary" onClick={() => setOpen(true)}>
        Open dialog
      </Button>
      <span className="text-text-muted text-body">{`Undo count: ${undoCount}`}</span>
      <Dialog
        open={open}
        onOpenChange={setOpen}
        title="Settings"
        footer={<Button onClick={() => setOpen(false)}>Done</Button>}
      />
    </div>
  );
}

export default function Example() {
  return (
    <ToastProvider>
      <ToastAndDialog />
    </ToastProvider>
  );
}

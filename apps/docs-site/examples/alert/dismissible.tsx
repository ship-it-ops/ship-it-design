import { useState } from 'react';
import { Alert, Button } from '@ship-it-ui/ui';

function DismissibleAlert() {
  const [open, setOpen] = useState(true);
  if (!open) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        Show the alert again
      </Button>
    );
  }
  return (
    <Alert
      tone="warn"
      title="GitHub token expires in 3 days"
      description="Generate a new token to avoid sync interruption."
      onDismiss={() => setOpen(false)}
      action={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost">
            Remind me later
          </Button>
          <Button size="sm">Renew token</Button>
        </div>
      }
    />
  );
}

export default function Example() {
  return (
    <div className="w-full max-w-[640px]">
      <DismissibleAlert />
    </div>
  );
}

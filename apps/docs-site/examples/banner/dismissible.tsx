import { useState } from 'react';
import { Banner, Button } from '@ship-it-ui/ui';

function DismissibleBanner() {
  const [open, setOpen] = useState(true);
  if (!open) {
    return (
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)}>
        Show the banner again
      </Button>
    );
  }
  return (
    <Banner
      tone="warn"
      onDismiss={() => setOpen(false)}
      action={
        <div className="flex items-center gap-2">
          <Button size="sm" variant="ghost">
            Remind me later
          </Button>
          <Button size="sm">Upgrade</Button>
        </div>
      }
    >
      You&apos;re on the trial plan — <strong>4 days remaining</strong>.
    </Banner>
  );
}

export default function Example() {
  return <DismissibleBanner />;
}

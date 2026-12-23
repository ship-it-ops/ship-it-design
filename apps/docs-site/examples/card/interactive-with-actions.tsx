'use client';

import { Button, Card } from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [last, setLast] = useState('nothing yet');
  return (
    <div className="flex flex-col gap-2">
      <Card
        title="payment-webhook"
        description="Click the card, or Tab to it and press Enter, to open the service. Restart is a separate control."
        onClick={() => setLast('opened payment-webhook')}
        actions={
          <Button size="sm" variant="ghost" onClick={() => setLast('restarted payment-webhook')}>
            Restart
          </Button>
        }
      />
      <p className="text-text-dim text-body-sm">Last action: {last}</p>
    </div>
  );
}

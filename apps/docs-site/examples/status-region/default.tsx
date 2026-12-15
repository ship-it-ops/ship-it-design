'use client';

import { Button, StatusRegion } from '@ship-it-ui/ui';
import { useState } from 'react';

export default function Example() {
  const [count, setCount] = useState(0);
  const message = count === 0 ? '' : `Saved ${count} ${count === 1 ? 'time' : 'times'}`;

  return (
    <div className="flex items-center gap-3">
      <Button onClick={() => setCount((n) => n + 1)}>Save</Button>
      {/* The words the screen reader hears, shown for a sighted reader. Hidden
          from assistive technology, which reads them from the status region. */}
      <span aria-hidden className="text-text-muted text-body-sm">
        {message ? `Announced: “${message}”` : 'Nothing announced yet'}
      </span>
      <StatusRegion message={message} />
    </div>
  );
}

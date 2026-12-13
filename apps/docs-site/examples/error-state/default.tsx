'use client';

import { ErrorState } from '@ship-it-ui/ui';
import { useEffect, useState } from 'react';

export default function Example() {
  const [retrying, setRetrying] = useState(false);

  // Stands in for a request: clear `retrying` when it ends.
  useEffect(() => {
    if (!retrying) return;
    const timer = setTimeout(() => setRetrying(false), 1000);
    return () => clearTimeout(timer);
  }, [retrying]);

  return (
    <div className="w-[320px]">
      <ErrorState
        description="The service catalogue did not answer. Your changes are saved."
        onRetry={() => setRetrying(true)}
        retrying={retrying}
      />
    </div>
  );
}

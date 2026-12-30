'use client';

import { Button, ErrorState, PageContainer } from '@ship-it-ui/ui';
import { useEffect, useRef, useState } from 'react';

export default function Example() {
  const titleRef = useRef<HTMLHeadingElement>(null);
  const [failed, setFailed] = useState(false);
  const [retrying, setRetrying] = useState(false);

  // The error takes the place of the page, so focus goes to its heading.
  useEffect(() => {
    if (failed) titleRef.current?.focus();
  }, [failed]);

  // Stands in for a request: clear `retrying` when it ends.
  useEffect(() => {
    if (!retrying) return;
    const timer = setTimeout(() => setRetrying(false), 1000);
    return () => clearTimeout(timer);
  }, [retrying]);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <Button
        variant="outline"
        onClick={() => {
          setRetrying(false);
          setFailed(!failed);
        }}
      >
        {failed ? 'Show the page' : 'Fail the page'}
      </Button>
      <PageContainer>
        {failed ? (
          <ErrorState
            // A real page passes h1; this docs page already has its own.
            titleAs="h2"
            titleRef={titleRef}
            plain
            // Focus moves to the heading, so a live region would read it twice.
            live="off"
            title="We couldn't load your services."
            description="The service catalogue did not answer. Your changes are saved."
            reference="req_8f2a91c4"
            onRetry={() => setRetrying(true)}
            retrying={retrying}
            retryVariant="primary"
            retrySize="md"
          />
        ) : (
          <p className="text-text-muted text-center">Your services are here.</p>
        )}
      </PageContainer>
    </div>
  );
}

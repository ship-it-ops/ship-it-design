'use client';

import { Button } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="flex max-w-full flex-col gap-4">
      <div data-testid="button-wrap-long" className="flex w-[300px] max-w-full flex-wrap gap-3">
        <Button wrap>Restart the payments service and every worker that depends on it</Button>
        <Button wrap variant="secondary" icon="✦">
          Copy the settings of the staging environment to production
        </Button>
        <Button wrap variant="outline" trailing="→">
          Compare this release with the one that is running now
        </Button>
        <Button wrap size="sm" variant="secondary">
          Show the logs of every worker that failed since the last release
        </Button>
      </div>
      <div data-testid="button-wrap-short" className="flex w-[300px] max-w-full items-center gap-3">
        <Button wrap>Restart</Button>
        <Button wrap size="sm" variant="secondary">
          Logs
        </Button>
      </div>
    </div>
  );
}

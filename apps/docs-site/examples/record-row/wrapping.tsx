'use client';

import { Avatar, Badge, Button, RecordCard, RecordRow } from '@ship-it-ui/ui';

const actions = (
  <>
    <Button size="sm" variant="secondary">
      Restart
    </Button>
    <Button size="sm" variant="secondary">
      View logs
    </Button>
  </>
);

const healthy = (
  <Badge variant="ok" size="sm" dot>
    Healthy
  </Badge>
);

/** In a narrow window the parts after the title drop to another line, and the title stays readable. */
export default function Example() {
  return (
    <div className="flex w-full flex-col gap-3">
      <RecordRow
        wrap
        data-testid="record-wrap-row"
        className="border-border rounded-[var(--card-radius)] border"
        title="payment-webhook-v2"
        subtitle="Payments"
        media={<Avatar name="Payment webhook" size="sm" />}
        status={healthy}
        meta="2h ago"
        actions={actions}
      />
      <RecordCard
        wrap
        data-testid="record-wrap-card"
        title="ledger-core"
        subtitle="Payments"
        media={<Avatar name="Ledger core" size="sm" />}
        status={healthy}
        actions={actions}
      />
      <RecordRow
        wrap
        data-testid="record-wrap-badge"
        className="border-border rounded-[var(--card-radius)] border"
        title="notify-dispatch"
        subtitle="Platform"
        status={
          <Badge truncate variant="warn" size="sm" dot>
            Waiting for approval from the payments, platform and identity teams
          </Badge>
        }
      />
    </div>
  );
}

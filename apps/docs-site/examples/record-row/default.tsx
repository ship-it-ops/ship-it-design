import { Avatar, Badge, RecordRow } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <RecordRow
      className="border-border w-full rounded-[var(--card-radius)] border"
      title="payment-webhook-v2"
      subtitle="Payments · node 20"
      media={<Avatar name="Payment webhook" size="sm" />}
      status={
        <Badge variant="ok" size="sm" dot>
          Healthy
        </Badge>
      }
      meta="Deployed 2 hours ago"
    />
  );
}

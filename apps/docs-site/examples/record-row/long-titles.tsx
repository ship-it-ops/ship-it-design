import { Avatar, Badge, RecordRow } from '@ship-it-ui/ui';

const services = [
  { id: 's1', name: 'payment-webhook-reconciliation-worker', owner: 'Payments' },
  { id: 's2', name: 'notification-dispatch-scheduler', owner: 'Platform' },
];

/**
 * In a narrow column the status and meta keep their width, so a one-line title
 * is cut to a few characters. `titleLines={2}` lets each name take two lines.
 */
export default function Example() {
  return (
    <ul className="border-border divide-border m-0 w-full max-w-[20rem] list-none divide-y overflow-hidden rounded-[var(--card-radius)] border p-0">
      {services.map((service) => (
        <li key={service.id}>
          <RecordRow
            title={service.name}
            titleLines={2}
            subtitle={service.owner}
            media={<Avatar name={service.name} size="sm" />}
            status={
              <Badge variant="ok" size="sm" dot>
                Healthy
              </Badge>
            }
            meta="2h ago"
          />
        </li>
      ))}
    </ul>
  );
}

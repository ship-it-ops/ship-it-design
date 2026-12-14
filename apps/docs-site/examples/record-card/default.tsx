import { Avatar, Badge, DescriptionItem, DescriptionList, RecordCard } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <RecordCard
      className="w-full max-w-[420px]"
      title="payment-webhook-v2"
      titleAs="h3"
      subtitle="Payments · node 20"
      media={<Avatar name="Payment webhook" size="md" />}
      status={
        <Badge variant="ok" dot>
          Healthy
        </Badge>
      }
      footer="Last deployed 2 hours ago"
    >
      <DescriptionList columns={2}>
        <DescriptionItem term="Owner">Payments</DescriptionItem>
        <DescriptionItem term="On call">Priya K.</DescriptionItem>
        <DescriptionItem term="Region">eu-west-1</DescriptionItem>
        <DescriptionItem term="p99">94ms</DescriptionItem>
      </DescriptionList>
    </RecordCard>
  );
}

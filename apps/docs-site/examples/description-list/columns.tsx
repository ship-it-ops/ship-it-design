import { DescriptionItem, DescriptionList } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <DescriptionList columns={4} minItemWidth="7rem" className="w-full">
      <DescriptionItem term="Status">Active</DescriptionItem>
      <DescriptionItem term="Owner">Ada Lovelace</DescriptionItem>
      <DescriptionItem term="Region">eu-west-1</DescriptionItem>
      <DescriptionItem term="Tier">Critical</DescriptionItem>
      <DescriptionItem term="Created">12 Mar 2026</DescriptionItem>
      <DescriptionItem term="Last deployed">2 hours ago</DescriptionItem>
      <DescriptionItem term="On call">{null}</DescriptionItem>
      <DescriptionItem term="Description" span="full">
        Receives payment webhooks, checks their signatures and queues them for the ledger.
      </DescriptionItem>
    </DescriptionList>
  );
}

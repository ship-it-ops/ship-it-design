import { DescriptionItem, DescriptionList } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <DescriptionList className="w-full">
      <DescriptionItem term="Status">Active</DescriptionItem>
      <DescriptionItem term="Owner">Ada Lovelace</DescriptionItem>
      <DescriptionItem term="Region">eu-west-1</DescriptionItem>
      <DescriptionItem term="Last deployed">2 hours ago</DescriptionItem>
    </DescriptionList>
  );
}

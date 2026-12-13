import { DescriptionItem, DescriptionList } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <DescriptionList layout="inline" className="w-full">
      <DescriptionItem term="Status">Active</DescriptionItem>
      <DescriptionItem term="Owner">Ada Lovelace</DescriptionItem>
      <DescriptionItem term="Region">eu-west-1</DescriptionItem>
      <DescriptionItem term="On call">{null}</DescriptionItem>
    </DescriptionList>
  );
}

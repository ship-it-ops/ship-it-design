import {
  Button,
  DescriptionItem,
  DescriptionList,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@ship-it-ui/ui';

export default function Example() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="secondary" trailing="▾">
          Service details
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[24rem] max-w-[calc(100vw-2rem)]">
        <div className="p-2">
          <DescriptionList columns={2}>
            <DescriptionItem term="Status">Active</DescriptionItem>
            <DescriptionItem term="Owner">Ada Lovelace</DescriptionItem>
            <DescriptionItem term="Region">eu-west-1</DescriptionItem>
            <DescriptionItem term="Dependents">142</DescriptionItem>
          </DescriptionList>
        </div>
      </PopoverContent>
    </Popover>
  );
}

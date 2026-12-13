import { Button, PageHeader } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <PageHeader
      className="w-full"
      title="Services"
      description="Every service in the workspace, with its owner and its health."
      actions={<Button>New service</Button>}
    />
  );
}

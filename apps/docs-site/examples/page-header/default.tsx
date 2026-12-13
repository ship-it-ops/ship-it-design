import { Button, PageHeader } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <PageHeader
      className="w-full"
      // A real page keeps the default h1; this docs page already has its own.
      titleAs="h3"
      title="Services"
      description="Every service in the workspace, with its owner and its health."
      actions={<Button>New service</Button>}
    />
  );
}

import { Badge, Breadcrumbs, Button, Crumb, PageHeader } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <PageHeader
      className="w-full"
      breadcrumbs={
        <Breadcrumbs>
          <Crumb href="/">Workspace</Crumb>
          <Crumb href="/services">Services</Crumb>
          <Crumb>payment-webhook</Crumb>
        </Breadcrumbs>
      }
      eyebrow="Service"
      // A real page keeps the default h1; this docs page already has its own.
      titleAs="h3"
      title="payment-webhook"
      description="Receives payment events from the provider and records them against an order."
      meta={
        <>
          <Badge variant="ok" dot>
            Healthy
          </Badge>
          <Badge>Production</Badge>
        </>
      }
      actions={
        <>
          <Button variant="secondary">Edit</Button>
          <Button>Deploy</Button>
        </>
      }
      divider
    />
  );
}

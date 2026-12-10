import { Badge, Button, Card, Switch } from '@ship-it-ui/ui';

function DeployCard() {
  return (
    <Card title="Deploy settings" description="Applies to the production environment.">
      <div className="flex flex-col gap-3">
        <Switch label="Auto-deploy on merge" defaultChecked />
        <div className="flex items-center gap-2">
          <Button>Deploy</Button>
          <Button variant="secondary">Cancel</Button>
          <Badge variant="info">info</Badge>
        </div>
      </div>
    </Card>
  );
}

export default function Example() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <DeployCard />
      <div data-theme="dark" className="bg-bg rounded-base p-4">
        <DeployCard />
      </div>
    </div>
  );
}

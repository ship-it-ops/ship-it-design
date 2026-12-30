'use client';

import { Badge, Button, Card, IconButton } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="flex w-full flex-col gap-4">
      <div data-testid="card-with-action">
        <Card
          title="Deploy pipeline"
          actions={
            <Button size="sm" variant="secondary">
              Configure
            </Button>
          }
        >
          <Badge variant="ok">Healthy</Badge>
          <p className="text-body-sm text-text-muted mt-2">
            Builds every branch and deploys the main one.
          </p>
        </Card>
      </div>
      <div data-testid="card-200" className="w-[200px]">
        <Card title="Continuousdeploymentconfigurationsynchronizationorchestrator" />
      </div>
      <div data-testid="card-160" className="w-[160px]">
        <Card title="Deploys" actions={<IconButton aria-label="Deploy settings" icon="⚙" />} />
      </div>
      <div data-testid="card-280" className="w-[280px]">
        <Card
          title="Release checklist"
          actions={
            <>
              <Button size="sm">Mark as done</Button>
              <Button size="sm" variant="ghost">
                Send back
              </Button>
              <Button size="sm" variant="ghost">
                Assign owner
              </Button>
            </>
          }
        />
      </div>
    </div>
  );
}

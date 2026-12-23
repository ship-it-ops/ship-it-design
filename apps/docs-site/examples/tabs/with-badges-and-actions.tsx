import { Button, Tab, Tabs, TabsContent, TabsList } from '@ship-it-ui/ui';

export default function Example() {
  const args = {
    variant: 'underline',
    defaultValue: 'open',
  } as const;
  return (
    <Tabs {...args}>
      <TabsList
        aria-label="Issues"
        actions={
          <Button size="sm" variant="secondary">
            New issue
          </Button>
        }
      >
        <Tab value="open" badge={12}>
          Open
        </Tab>
        <Tab value="closed" badge={48}>
          Closed
        </Tab>
        <Tab value="all">All</Tab>
      </TabsList>
      <TabsContent value="open" className="text-text-muted text-body">
        12 open issues.
      </TabsContent>
      <TabsContent value="closed" className="text-text-muted text-body">
        48 closed issues.
      </TabsContent>
      <TabsContent value="all" className="text-text-muted text-body">
        Every issue.
      </TabsContent>
    </Tabs>
  );
}

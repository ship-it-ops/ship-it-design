import { PageContainer, PageHeader } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <PageContainer>
      <PageHeader
        // A real page keeps the default h1; this docs page already has its own.
        titleAs="h3"
        title="Services"
        description="Every service in the workspace."
      />
      <div className="border-border bg-panel-2 rounded-base h-[96px] border border-dashed" />
      <div className="border-border bg-panel-2 rounded-base h-[160px] border border-dashed" />
    </PageContainer>
  );
}

import { PageContainer, PageHeader } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <PageContainer>
      <PageHeader title="Services" description="Every service in the workspace." />
      <div className="border-border bg-panel-2 rounded-base h-[96px] border border-dashed" />
      <div className="border-border bg-panel-2 rounded-base h-[160px] border border-dashed" />
    </PageContainer>
  );
}

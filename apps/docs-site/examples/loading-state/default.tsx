import { LoadingState } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="rounded-base border-border flex h-[200px] w-full border border-dashed">
      <LoadingState className="w-full" />
    </div>
  );
}

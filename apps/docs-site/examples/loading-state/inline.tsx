import { LoadingState } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="text-body flex w-full flex-col gap-3">
      <div className="flex items-center gap-2">
        <span>Owners</span>
        <LoadingState layout="inline" size="sm" label="Looking up owners" />
      </div>
      <div className="flex items-center gap-2">
        <span>Recent deploys</span>
        <LoadingState layout="inline" size="sm" delayed />
      </div>
    </div>
  );
}

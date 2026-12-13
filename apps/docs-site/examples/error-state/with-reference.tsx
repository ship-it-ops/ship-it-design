import { Button, ErrorState } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="w-[320px]">
      <ErrorState
        title="We couldn't load your deploys."
        description="The deploy service timed out. If it keeps happening, quote the reference to support."
        reference="req_8f2a91c4"
        onRetry={() => {}}
        action={
          <Button variant="ghost" size="sm">
            Contact support
          </Button>
        }
      />
    </div>
  );
}

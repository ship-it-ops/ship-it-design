import { CopyButton } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <CopyButton value="https://example.com/boards/42" variant="outline">
        Copy link
      </CopyButton>
      <CopyButton
        value="https://example.com/invite/7f3a"
        variant="outline"
        copiedLabel="Invite link copied"
      >
        Copy invite link
      </CopyButton>
    </div>
  );
}

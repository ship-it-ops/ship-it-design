import { CopyButton } from '@ship-it-ui/ui';

const command = 'pnpm add @ship-it-ui/ui';

export default function Example() {
  return (
    <div className="flex items-center gap-2">
      <code className="bg-panel-2 text-mono rounded-xs px-2 py-1 font-mono">{command}</code>
      <CopyButton value={command} copyLabel="Copy the install command" />
    </div>
  );
}

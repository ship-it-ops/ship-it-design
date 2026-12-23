import { CodeBlock } from '@ship-it-ui/ui';

const code = `import { Button } from '@ship-it-ui/ui';

export function SaveButton({ onSave }: { onSave: () => void }) {
  return <Button onClick={onSave} variant="primary" aria-describedby="save-hint">Save the changes to this board</Button>;
}`;

export default function Example() {
  return (
    <CodeBlock
      className="w-full"
      title="save-button.tsx"
      language="tsx"
      code={code}
      copyLabel="Copy save-button.tsx"
    />
  );
}

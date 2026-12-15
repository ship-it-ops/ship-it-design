import { CodeBlock } from '@ship-it-ui/ui';

export default function Example() {
  return (
    <CodeBlock
      className="w-full"
      code="pnpm add @ship-it-ui/ui @ship-it-ui/tokens"
      copyLabel="Copy the install command"
    />
  );
}

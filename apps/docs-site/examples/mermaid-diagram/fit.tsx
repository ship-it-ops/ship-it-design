'use client';

import { MermaidDiagram } from '@ship-it-ui/markdown/mermaid';

const chart = [
  'flowchart LR',
  '  change[Change] --> review[Review] --> staging[Staging] --> prod[Production]',
].join('\n');

export default function Example() {
  // The same chart in two boxes of one width: the first shrinks to its box, the second scrolls.
  return (
    <div className="flex w-full flex-col gap-6">
      <div data-testid="mermaid-with-fit" className="w-full max-w-[640px]">
        <MermaidDiagram chart={chart} label="Release steps, shrunk to the box" fit />
      </div>
      <div data-testid="mermaid-without-fit" className="w-full max-w-[640px]">
        <MermaidDiagram chart={chart} label="Release steps, at their natural size" />
      </div>
    </div>
  );
}

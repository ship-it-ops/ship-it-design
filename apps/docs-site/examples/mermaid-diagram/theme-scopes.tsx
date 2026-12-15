'use client';

import { MermaidDiagram } from '@ship-it-ui/markdown/mermaid';

const chart = [
  'flowchart LR',
  '  draft[Draft] --> review{Approved?}',
  '  review -- Yes --> merge[Merge]',
  '  review -- No --> draft',
].join('\n');

export default function Example() {
  // The same text twice: each diagram reads the colours of the scope it sits in.
  return (
    <div className="flex w-full flex-col gap-4">
      <MermaidDiagram chart={chart} label="Review loop, in the page's theme" />
      <div data-theme="dark" className="bg-bg text-text rounded-md p-4">
        <MermaidDiagram chart={chart} label="Review loop, in a dark scope" />
      </div>
    </div>
  );
}

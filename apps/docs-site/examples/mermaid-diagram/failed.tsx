'use client';

import { MermaidDiagram } from '@ship-it-ui/markdown/mermaid';

export default function Example() {
  // The arrow has nowhere to go, so the text does not parse: the source is shown, with why.
  return (
    <div className="w-full">
      <MermaidDiagram chart="flowchart TD; A -->" label="An unfinished flowchart" />
    </div>
  );
}

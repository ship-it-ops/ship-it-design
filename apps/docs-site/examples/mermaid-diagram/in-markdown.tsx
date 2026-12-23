'use client';

import { Markdown } from '@ship-it-ui/markdown';
import { mermaidFence } from '@ship-it-ui/markdown/mermaid';

/** Defined outside the component, so the same object reaches `Markdown` on every render. */
const fences = { mermaid: mermaidFence };

const FENCE = '```';

const text = [
  'A change reaches production in four steps:',
  '',
  `${FENCE}mermaid`,
  'flowchart LR',
  '  accTitle: From change to production',
  '  change[Change] --> review[Review] --> staging[Staging] --> prod[Production]',
  FENCE,
  '',
  '- Any step can stop the change.',
  '- Staging runs the same build as production.',
].join('\n');

export default function Example() {
  return (
    <Markdown className="w-full" fences={fences}>
      {text}
    </Markdown>
  );
}

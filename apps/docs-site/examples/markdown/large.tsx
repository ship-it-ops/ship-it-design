'use client';

import { Markdown } from '@ship-it-ui/markdown';

const text = [
  '# Moving to the shared cache',
  '',
  'Every package now reads and writes one build cache at the workspace root. This guide explains',
  'what changes for you and how to move a package over.',
  '',
  '## Before you start',
  '',
  'Finish or set aside any build that is running. The old cache is not read again, so the first',
  'build after the move takes as long as a clean one.',
  '',
  '### Check your version',
  '',
  'Run `pnpm --version` and compare it with the version the workspace names. An older one writes',
  'a lockfile that the rest of the team cannot use.',
].join('\n');

export default function Example() {
  // The example sits under one of this page's h2 headings, so the text's `#` renders as an h3.
  return (
    <Markdown size="lg" headingLevel={3} className="w-full max-w-prose">
      {text}
    </Markdown>
  );
}

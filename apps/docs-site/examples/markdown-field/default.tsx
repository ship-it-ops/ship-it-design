'use client';

import { MarkdownField } from '@ship-it-ui/markdown';
import { useState } from 'react';

const start = [
  '**Builds are twice as fast.** The cache moved to the workspace root, and type checks run in',
  'parallel.',
  '',
  '- Run `pnpm install` to update the lockfile',
  '- Clear the old cache once',
].join('\n');

export default function Example() {
  const [text, setText] = useState(start);

  // Outside a `Field`, the textarea is named with `aria-label`.
  return (
    <div className="w-full max-w-[560px]">
      <MarkdownField aria-label="Release notes" value={text} onValueChange={setText} />
    </div>
  );
}

import { Markdown, type FenceRenderer } from '@ship-it-ui/markdown';
import { Badge } from '@ship-it-ui/ui';

/**
 * Draws a `steps` fence as a numbered list, one step a line. Defined outside the component, so
 * the same object reaches `Markdown` on every render and its memo holds.
 */
const fences: Record<string, FenceRenderer> = {
  steps: ({ code }) => (
    <ol className="m-0 flex list-none flex-col gap-2 ps-0">
      {code
        .split('\n')
        .filter((line) => line.trim() !== '')
        .map((line, index) => (
          <li key={`${index}-${line}`} className="flex items-center gap-2">
            <Badge variant="accent" size="sm">
              {index + 1}
            </Badge>
            <span dir="auto">{line}</span>
          </li>
        ))}
    </ol>
  ),
};

const FENCE = '```';

const text = [
  'To release a package:',
  '',
  `${FENCE}steps`,
  'Add a changeset',
  'Merge the release pull request',
  'Check the published version',
  FENCE,
  '',
  'Any other fence is drawn as a code block:',
  '',
  `${FENCE}bash`,
  'pnpm changeset',
  FENCE,
].join('\n');

export default function Example() {
  return (
    <Markdown className="w-full" fences={fences}>
      {text}
    </Markdown>
  );
}

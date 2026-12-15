import { Markdown } from '@ship-it-ui/markdown';
import { Card } from '@ship-it-ui/ui';

const text = [
  '# Summary',
  '',
  'The new cache halves the build time.',
  '',
  '## Risks',
  '',
  'The first build after the update is no faster.',
].join('\n');

export default function Example() {
  // The example sits under one of this page's h2 headings, so the card's title is an h3, the
  // comment's `#` renders as an h4 and its `##` as an h5: the text's headings sit under the card's
  // own, and no level is skipped. Their size still follows their depth in the text.
  return (
    <Card title="Review comment" titleAs="h3" className="w-full max-w-[480px]">
      <Markdown size="sm" headingLevel={4}>
        {text}
      </Markdown>
    </Card>
  );
}

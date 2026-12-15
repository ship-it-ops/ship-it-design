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
  // The card's title is an h4, so the comment's `#` renders as an h5 and its `##` as an h6: the
  // text's headings sit under the card's own. Their size still follows their depth in the text.
  return (
    <Card title="Review comment" titleAs="h4" className="w-full max-w-[480px]">
      <Markdown size="sm" headingLevel={5}>
        {text}
      </Markdown>
    </Card>
  );
}

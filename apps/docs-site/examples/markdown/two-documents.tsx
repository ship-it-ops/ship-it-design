import { Markdown } from '@ship-it-ui/markdown';

const first = [
  '# Build cache',
  '',
  'The cache moved to the workspace root.[^1]',
  '',
  '[^1]: It was in each package before.',
].join('\n');

const second = [
  '# Type checks',
  '',
  'Type checks now run in parallel.[^1]',
  '',
  '[^1]: On a machine with four cores or more.',
].join('\n');

export default function Example() {
  // Both texts name their footnote `1`. Each instance prefixes its footnote ids, so each
  // reference leads to its own note and each note back to its own reference.
  //
  // The example sits under one of this page's h2 headings, so each text's `#` renders as an h3
  // and its footnotes heading, at the level of a `##`, as an h4 under it: no level is skipped.
  return (
    <div className="grid w-full gap-6 md:grid-cols-2">
      <Markdown headingLevel={3}>{first}</Markdown>
      <Markdown headingLevel={3}>{second}</Markdown>
    </div>
  );
}

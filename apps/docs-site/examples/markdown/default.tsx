import { Markdown } from '@ship-it-ui/markdown';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/** Puts the site's base path in front of an address on this site; leaves any other alone. */
function withBasePath(url: string) {
  return url.startsWith('/') && !url.startsWith('//') ? `${basePath}${url}` : undefined;
}

const FENCE = '```';

const text = [
  '# Release 1.5',
  '',
  'Builds are **twice as fast**, the cache is *smaller*, and the old flag is ~~deprecated~~ gone.',
  'Run `pnpm build` to try it.[^cache] Read [the routing guide](/get-started/routing/) or',
  '[the CommonMark help](https://commonmark.org/help/).',
  '',
  '## What changed',
  '',
  '- The build cache moved to the workspace root',
  '- Type checks run in parallel',
  '',
  '1. Update the lockfile',
  '2. Clear the old cache',
  '',
  '- [x] Release notes written',
  '- [ ] Blog post published',
  '',
  '> Measure before you tune: most of the time went to one step.',
  '',
  '---',
  '',
  '| Step | Before | After |',
  '| :--- | -----: | ----: |',
  '| Install | 42 s | 18 s |',
  '| Type check | 3 min | 1 min |',
  '',
  `${FENCE}bash`,
  'pnpm install --frozen-lockfile',
  'pnpm build',
  FENCE,
  '',
  '![Build times for the last six releases](/examples/markdown-sample.svg)',
  '',
  '[^cache]: The first build after the update fills the new cache, so it is no faster.',
].join('\n');

export default function Example() {
  // The example sits under one of this page's h2 headings, so the text's `#` renders as an h3.
  return (
    <Markdown className="w-full" headingLevel={3} transformUrl={withBasePath}>
      {text}
    </Markdown>
  );
}

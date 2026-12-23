import { Markdown } from '@ship-it-ui/markdown';

const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '';

/**
 * The text addresses the image from the site's root. `transformUrl` puts the site's base path in
 * front of such an address, so it also works when the site is served from a sub-path.
 */
function withBasePath(url: string) {
  return url.startsWith('/') && !url.startsWith('//') ? `${basePath}${url}` : undefined;
}

const text = [
  'Build times fell in every release this year:',
  '',
  '![Build times for the last six releases](/examples/markdown-sample.svg)',
].join('\n');

export default function Example() {
  return (
    <div className="grid w-full gap-6 md:grid-cols-2">
      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-caption text-text-muted m-0">Images on, the default</p>
        <Markdown transformUrl={withBasePath}>{text}</Markdown>
      </div>
      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-caption text-text-muted m-0">Images off: each one is a link to it</p>
        <Markdown images={false} transformUrl={withBasePath}>
          {text}
        </Markdown>
      </div>
    </div>
  );
}

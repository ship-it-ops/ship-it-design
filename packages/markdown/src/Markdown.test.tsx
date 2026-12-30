import { isInternalHref, LinkProvider, type LinkComponentProps } from '@ship-it-ui/ui';
import { render, screen, within } from '@testing-library/react';
import { createRef, forwardRef } from 'react';
import { renderToString } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Markdown, type FenceRenderer } from './Markdown';
import { MarkdownProvider } from './MarkdownProvider';

/** A router link stub that marks the anchor it renders with `data-router={name}`. */
function routerLink(name: string) {
  return forwardRef<HTMLAnchorElement, LinkComponentProps>(function RouterLink(
    { children, ...props },
    ref,
  ) {
    return (
      <a data-router={name} {...props} ref={ref}>
        {children}
      </a>
    );
  });
}

const TrueLink = routerLink('true');
const OuterLink = routerLink('outer');
const InnerLink = routerLink('inner');

/** A document that uses every element the component draws. */
const EVERY_ELEMENT = [
  '# Release notes',
  '',
  '## What changed',
  '',
  'The **build** is *faster*, ~~slower~~ and uses `pnpm`.[^speed] Read [the guide](/docs/guide) or [the site](https://a.example).',
  '',
  '- First',
  '- Second',
  '',
  '1. One',
  '2. Two',
  '',
  '- [x] Done item',
  '- [ ] Open item',
  '',
  '> A quote',
  '',
  '---',
  '',
  '| Name | Count |',
  '| :--- | ----: |',
  '| a | 1 |',
  '',
  '```ts',
  'const a = 1;',
  '```',
  '',
  '![A diagram](/a.png)',
  '',
  '[^speed]: Measured on one machine.',
].join('\n');

describe('Markdown: elements', () => {
  it('renders a heading at each depth, styled by its depth in the text', () => {
    render(
      <Markdown>
        {'# One\n\n## Two\n\n### Three\n\n#### Four\n\n##### Five\n\n###### Six'}
      </Markdown>,
    );
    const one = screen.getByRole('heading', { level: 2, name: 'One' });
    expect(one).toHaveClass('text-h3', 'text-text', 'm-0', 'font-medium');
    expect(one).toHaveAttribute('dir', 'auto');
    expect(screen.getByRole('heading', { level: 3, name: 'Two' })).toHaveClass('text-h4');
    expect(screen.getByRole('heading', { level: 4, name: 'Three' })).toHaveClass('text-title');
    expect(screen.getByRole('heading', { level: 5, name: 'Four' })).toHaveClass('text-title-sm');
    expect(screen.getByRole('heading', { level: 6, name: 'Five' })).toHaveClass(
      'text-body',
      'font-semibold',
    );
    expect(screen.getByRole('heading', { level: 6, name: 'Six' })).toHaveClass(
      'text-body',
      'font-semibold',
    );
  });

  it('renders a paragraph', () => {
    const { container } = render(<Markdown>{'A paragraph.'}</Markdown>);
    const paragraph = container.querySelector('p');
    expect(paragraph).toHaveTextContent('A paragraph.');
    expect(paragraph).toHaveClass('m-0');
    expect(paragraph).toHaveAttribute('dir', 'auto');
  });

  it('renders an unordered list', () => {
    render(<Markdown>{'- First\n- Second'}</Markdown>);
    const list = screen.getByRole('list');
    expect(list.tagName).toBe('UL');
    expect(list).toHaveClass('list-disc', 'ps-5');
    expect(within(list).getAllByRole('listitem')[0]).toHaveAttribute('dir', 'auto');
  });

  it('renders an ordered list, from the number it starts at', () => {
    render(<Markdown>{'3. Three\n4. Four'}</Markdown>);
    const list = screen.getByRole('list');
    expect(list.tagName).toBe('OL');
    expect(list).toHaveClass('list-decimal');
    expect(list).toHaveAttribute('start', '3');
  });

  it('renders a task list with a labelled mark for each item and no form control', () => {
    render(<Markdown>{'- [x] Ship it\n- [ ] Write it **up**'}</Markdown>);
    const list = screen.getByRole('list');
    expect(list).toHaveClass('list-none', 'ps-0');
    expect(list).not.toHaveClass('list-disc');
    const [done, open] = within(list).getAllByRole('listitem');
    expect(done).toHaveClass('flex', 'items-start', 'gap-2');
    expect(within(done!).getByRole('img', { name: 'Done' })).toBeInTheDocument();
    expect(within(open!).getByRole('img', { name: 'Not done' })).toBeInTheDocument();
    expect(open).toHaveTextContent('Write it up');
    expect(screen.queryByRole('checkbox')).toBeNull();
  });

  it('names the task marks from `labels`', () => {
    render(
      <Markdown labels={{ taskDone: 'Finished', taskOpen: 'To do' }}>
        {'- [x] Ship it\n- [ ] Write it'}
      </Markdown>,
    );
    expect(screen.getByRole('img', { name: 'Finished' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'To do' })).toBeInTheDocument();
  });

  it('renders a block quote', () => {
    const { container } = render(<Markdown>{'> A quote'}</Markdown>);
    const quote = container.querySelector('blockquote');
    expect(quote).toHaveTextContent('A quote');
    expect(quote).toHaveClass('border-s-2', 'text-text-muted');
    expect(quote).toHaveAttribute('dir', 'auto');
  });

  it('renders a rule', () => {
    render(<Markdown>{'Above\n\n---\n\nBelow'}</Markdown>);
    expect(screen.getByRole('separator')).toHaveClass('border-border', 'border-t');
  });

  it('renders emphasis, strong emphasis and strikethrough', () => {
    const { container } = render(<Markdown>{'*soft* **loud** ~~gone~~'}</Markdown>);
    expect(container.querySelector('em')).toHaveClass('italic');
    expect(container.querySelector('strong')).toHaveClass('font-semibold');
    expect(container.querySelector('del')).toHaveClass('line-through');
    expect(container.querySelector('del')).toHaveTextContent('gone');
  });

  it('renders inline code left to right', () => {
    const { container } = render(<Markdown>{'Run `pnpm build` first.'}</Markdown>);
    const code = container.querySelector('code');
    expect(code).toHaveTextContent('pnpm build');
    expect(code).toHaveClass('font-mono', 'text-mono', 'bg-panel-2');
    expect(code).toHaveAttribute('dir', 'ltr');
  });

  it('renders a code block', () => {
    render(<Markdown>{'```\nmake all\n```'}</Markdown>);
    const group = screen.getByRole('group', { name: 'Code' });
    expect(group).toHaveTextContent('make all');
    expect(group.querySelector('code')).toHaveClass('font-mono');
  });

  it('renders a table, and aligns its columns with classes rather than attributes', () => {
    const { container } = render(
      <Markdown>{'| a | b | c | d |\n| :- | :-: | -: | - |\n| 1 | 2 | 3 | 4 |'}</Markdown>,
    );
    const table = screen.getByRole('table');
    expect(table).toHaveClass('w-full', 'border-collapse');
    const headers = within(table).getAllByRole('columnheader');
    expect(headers[0]).toHaveClass('font-medium', 'border-b', 'text-start');
    expect(headers[1]).toHaveClass('text-center');
    expect(headers[2]).toHaveClass('text-end');
    expect(headers[0]).toHaveAttribute('dir', 'auto');
    const cells = within(table).getAllByRole('cell');
    expect(cells[0]).toHaveClass('align-top', 'text-start');
    expect(cells[1]).toHaveClass('text-center');
    expect(cells[2]).toHaveClass('text-end');
    expect(cells[3]).toHaveAttribute('dir', 'auto');
    expect(container.querySelector('[align]')).toBeNull();
    expect(container.querySelector('[style]')).toBeNull();
  });

  it('aligns a column with no alignment to the start', () => {
    render(<Markdown>{'| a | b |\n| - | -: |\n| 1 | 2 |'}</Markdown>);
    const [plainHeader, endHeader] = screen.getAllByRole('columnheader');
    const [plainCell, endCell] = screen.getAllByRole('cell');
    expect(plainHeader).toHaveClass('text-start');
    expect(plainCell).toHaveClass('text-start');
    expect(endHeader).not.toHaveClass('text-start');
    expect(endCell).not.toHaveClass('text-start');
  });

  it('renders a link as a TextLink', () => {
    render(<Markdown>{'Read [the guide](/docs/guide "The guide").'}</Markdown>);
    const link = screen.getByRole('link', { name: 'the guide' });
    expect(link).toHaveAttribute('href', '/docs/guide');
    expect(link).toHaveAttribute('title', 'The guide');
    expect(link).toHaveClass('underline', 'text-accent-text');
  });

  it('renders an image', () => {
    render(<Markdown>{'![A diagram](/a.png "Figure 1")'}</Markdown>);
    const image = screen.getByRole('img', { name: 'A diagram' });
    expect(image).toHaveAttribute('src', '/a.png');
    expect(image).toHaveAttribute('title', 'Figure 1');
    expect(image).toHaveClass('max-w-full', 'h-auto', 'rounded-xs');
  });

  it('renders footnotes under a heading, with a link to each and back', () => {
    const { container } = render(
      <Markdown>{'Fast.[^speed]\n\n[^speed]: Measured once.'}</Markdown>,
    );
    const heading = screen.getByRole('heading', { name: 'Footnotes' });
    expect(heading).toHaveClass('text-title-sm');
    const section = container.querySelector('section');
    expect(section).toHaveClass('border-t');
    expect(section).toContainElement(heading);
    expect(within(section!).getByRole('list')).toHaveClass('list-decimal');
    expect(screen.getByRole('link', { name: '1' })).toHaveClass('underline');
    expect(screen.getByRole('link', { name: 'Back to reference 1' })).toBeInTheDocument();
  });

  it('applies `size` and `className` to its root, and forwards a ref to it', () => {
    const ref = createRef<HTMLDivElement>();
    const { container, rerender } = render(
      <Markdown ref={ref} className="max-w-prose" data-testid="doc">
        {'Text'}
      </Markdown>,
    );
    const root = screen.getByTestId('doc');
    expect(ref.current).toBe(root);
    expect(container.firstChild).toBe(root);
    expect(root).toHaveClass(
      'text-body',
      'text-text',
      'flex',
      'flex-col',
      'leading-[1.6]',
      'max-w-prose',
    );
    rerender(
      <Markdown size="sm" data-testid="doc">
        {'Text'}
      </Markdown>,
    );
    expect(screen.getByTestId('doc')).toHaveClass('text-body-sm', 'leading-[1.6]');
    expect(screen.getByTestId('doc')).not.toHaveClass('text-body');
  });

  it('puts no `node` attribute on any element', () => {
    const { container } = render(
      <LinkProvider component={TrueLink}>
        <Markdown images={(src) => src !== '/b.png'}>
          {EVERY_ELEMENT + '\n\n![Second](/b.png)'}
        </Markdown>
      </LinkProvider>,
    );
    expect(container.querySelectorAll('*').length).toBeGreaterThan(40);
    expect(container.querySelector('[node]')).toBeNull();
  });
});

describe('Markdown: size', () => {
  const TEXT = [
    '# One',
    '## Two',
    '### Three',
    '#### Four',
    '##### Five',
    '###### Six',
    'Text with `code`.[^1]',
    '```\nblock\n```',
    '[^1]: A note.',
  ].join('\n\n');
  const HEADINGS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Footnotes'];

  /** The `class` of the root, of each heading in `HEADINGS`, and of the footnotes section. */
  function classesOf(container: HTMLElement) {
    return {
      root: container.firstElementChild?.className,
      headings: HEADINGS.map((name) => screen.getByRole('heading', { name }).className),
      footnotes: container.querySelector('section')?.className,
    };
  }

  const LARGE = {
    root: 'text-text flex min-w-0 flex-col gap-3 break-words text-body-lg leading-[1.6]',
    headings: [
      'font-heading text-text m-0 font-medium text-h2',
      'font-heading text-text m-0 font-medium text-h3',
      'font-heading text-text m-0 font-medium text-h4',
      'font-heading text-text m-0 font-medium text-title',
      'font-heading text-text m-0 text-body-lg font-semibold',
      'font-heading text-text m-0 text-body-lg font-semibold',
      'font-heading text-text m-0 font-medium text-title',
    ],
    footnotes: 'border-border flex flex-col gap-2 border-t pt-3 text-body',
  };

  it('sets the text, every heading and the footnotes larger at lg', () => {
    const { container } = render(<Markdown size="lg">{TEXT}</Markdown>);
    expect(classesOf(container)).toEqual(LARGE);
  });

  it('takes lg from a MarkdownProvider', () => {
    const { container } = render(
      <MarkdownProvider size="lg">
        <Markdown>{TEXT}</Markdown>
      </MarkdownProvider>,
    );
    expect(classesOf(container)).toEqual(LARGE);
  });

  it.each([
    ['sm', 'text-body-sm'],
    ['md', 'text-body'],
  ] as const)('keeps the classes it had at %s', (size, textClass) => {
    const { container } = render(<Markdown size={size}>{TEXT}</Markdown>);
    expect(classesOf(container)).toEqual({
      root: `text-text flex min-w-0 flex-col gap-3 break-words ${textClass} leading-[1.6]`,
      headings: [
        'font-heading text-text m-0 font-medium text-h3',
        'font-heading text-text m-0 font-medium text-h4',
        'font-heading text-text m-0 font-medium text-title',
        'font-heading text-text m-0 font-medium text-title-sm',
        'font-heading text-text m-0 text-body font-semibold',
        'font-heading text-text m-0 text-body font-semibold',
        'font-heading text-text text-title-sm m-0 font-medium',
      ],
      footnotes: 'border-border text-body-sm flex flex-col gap-2 border-t pt-3',
    });
  });

  it('draws inline code and code blocks the same at lg as at md', () => {
    const { container: medium } = render(<Markdown>{TEXT}</Markdown>);
    const { container: large } = render(<Markdown size="lg">{TEXT}</Markdown>);
    const codeClasses = (container: HTMLElement) =>
      Array.from(container.querySelectorAll('code, pre'), (element) => element.className);
    expect(codeClasses(large)).toHaveLength(3);
    expect(codeClasses(large)).toEqual(codeClasses(medium));
  });
});

describe('Markdown: what it refuses to render', () => {
  it('shows a script tag in the text as text, with no script element', () => {
    const { container } = render(<Markdown>{'<script>alert(1)</script>'}</Markdown>);
    expect(container).toHaveTextContent('<script>alert(1)</script>');
    expect(container.querySelector('script')).toBeNull();
  });

  it('shows an image tag in the text as text, with no image', () => {
    const { container, rerender } = render(<Markdown>{'<img src=x onerror=alert(1)>'}</Markdown>);
    expect(container).toHaveTextContent('<img src=x onerror=alert(1)>');
    expect(container.querySelector('img')).toBeNull();
    rerender(<Markdown>{'![x](/x.png)'}</Markdown>);
    expect(container.querySelector('img')).not.toBeNull();
  });

  it('keeps the paragraph around a bare tag', () => {
    render(<Markdown>{'before <x> after'}</Markdown>);
    expect(screen.getByText('before <x> after').tagName).toBe('P');
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', 'vbscript:x'])(
    'renders a link to `%s` as its text, with no link',
    (url) => {
      const { container } = render(<Markdown>{`[a](${url}) and [b](/b)`}</Markdown>);
      expect(screen.getByText('a')).toBeInTheDocument();
      expect(screen.queryByRole('link', { name: 'a' })).toBeNull();
      expect(container.querySelectorAll('a')).toHaveLength(1);
      expect(screen.getByRole('link', { name: 'b' })).toHaveAttribute('href', '/b');
    },
  );

  it('rewrites a link and an image through `transformUrl`, telling it which is which', () => {
    const transformUrl = vi.fn((url: string) =>
      url.startsWith('/docs/') ? `/app${url}` : undefined,
    );
    render(<Markdown transformUrl={transformUrl}>{'[guide](/docs/a) ![chart](/docs/a)'}</Markdown>);
    expect(screen.getByRole('link', { name: 'guide' })).toHaveAttribute('href', '/app/docs/a');
    expect(screen.getByRole('img', { name: 'chart' })).toHaveAttribute('src', '/app/docs/a');
    expect(transformUrl).toHaveBeenCalledWith('/docs/a', 'link');
    expect(transformUrl).toHaveBeenCalledWith('/docs/a', 'image');
  });

  it('drops a link when `transformUrl` returns null, and leaves it when it returns undefined', () => {
    const { container, rerender } = render(
      <Markdown transformUrl={() => null}>{'[guide](/docs/a)'}</Markdown>,
    );
    expect(screen.getByText('guide')).toBeInTheDocument();
    expect(container.querySelector('a')).toBeNull();
    rerender(<Markdown transformUrl={() => undefined}>{'[guide](/docs/a)'}</Markdown>);
    expect(screen.getByRole('link', { name: 'guide' })).toHaveAttribute('href', '/docs/a');
  });

  it.each([
    ['by default', undefined],
    ['with `images={false}`', false],
  ] as const)('checks the address `transformUrl` returns, %s', (_when, images) => {
    const toScript = () => 'javascript:alert(1)';
    const { container } = render(
      <Markdown transformUrl={toScript} images={images}>
        {'[guide](/docs/a)\n\n![chart](/a.png)'}
      </Markdown>,
    );
    expect(screen.getByText('guide')).toBeInTheDocument();
    expect(screen.getByText('chart')).toBeInTheDocument();
    expect(container.querySelector('a')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  it('renders an image as an img that loads lazily and sends no referrer, by default', () => {
    render(<Markdown>{'![A diagram](/a.png)'}</Markdown>);
    const image = screen.getByRole('img', { name: 'A diagram' });
    expect(image.tagName).toBe('IMG');
    expect(image).toHaveAttribute('loading', 'lazy');
    expect(image).toHaveAttribute('decoding', 'async');
    expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
  });

  it('renders an image as a link to it, named by its alt text, with `images={false}`', () => {
    const { container } = render(
      <Markdown images={false}>{'![A diagram](/a.png)\n\n![](/b.png)'}</Markdown>,
    );
    expect(container.querySelector('img')).toBeNull();
    expect(screen.getByRole('link', { name: 'A diagram' })).toHaveAttribute('href', '/a.png');
    expect(screen.getByRole('link', { name: 'Image' })).toHaveAttribute('href', '/b.png');
  });

  it('names an image link with no alt text from `labels`, and marks one to another site', () => {
    render(
      <Markdown images={false} labels={{ image: 'Picture' }}>
        {'![](/b.png)\n\n![Remote](https://a.example/c.png)'}
      </Markdown>,
    );
    expect(screen.getByRole('link', { name: 'Picture' })).toHaveAttribute('href', '/b.png');
    const remote = screen.getByRole('link', { name: 'Remote (opens in a new tab)' });
    expect(remote).toHaveAttribute('target', '_blank');
  });

  it('asks an `images` function about each address', () => {
    const { container } = render(
      <Markdown images={(src) => src.endsWith('.png')}>
        {'![png](/a.png)\n\n![gif](/a.gif)'}
      </Markdown>,
    );
    const images = container.querySelectorAll('img');
    expect(images).toHaveLength(1);
    expect(images[0]).toHaveAttribute('src', '/a.png');
    expect(screen.getByRole('link', { name: 'gif' })).toHaveAttribute('href', '/a.gif');
  });

  it('with `images={isInternalHref}`, loads an image from this site', () => {
    render(<Markdown images={isInternalHref}>{'![x](/a.png)'}</Markdown>);
    expect(screen.getByRole('img', { name: 'x' })).toHaveAttribute('src', '/a.png');
  });

  it.each(['https://example.com/a.png', '//evil.example/a.png'])(
    'with `images={isInternalHref}`, draws an image from `%s` as a link',
    (src) => {
      const { container } = render(<Markdown images={isInternalHref}>{`![x](${src})`}</Markdown>);
      expect(container.querySelector('img')).toBeNull();
      const link = screen.getByRole('link', { name: 'x (opens in a new tab)' });
      expect(link).toHaveAttribute('href', src);
    },
  );

  it('with `images={isInternalHref}`, loads a backslash address in the text as the same-site path the parser escapes it to', () => {
    const { container } = render(
      <Markdown images={isInternalHref}>{'![x](/\\evil.example/a.png)'}</Markdown>,
    );
    const image = container.querySelector('img');
    expect(image).not.toBeNull();
    expect(image).toHaveAttribute('src', '/%5Cevil.example/a.png');
  });

  it('with `images={isInternalHref}`, draws an unescaped backslash address from `transformUrl` as a link', () => {
    const { container } = render(
      <Markdown images={isInternalHref} transformUrl={() => '/\\evil.example/a.png'}>
        {'![x](/a.png)'}
      </Markdown>,
    );
    expect(container.querySelector('img')).toBeNull();
    const link = screen.getByRole('link', { name: 'x (opens in a new tab)' });
    expect(link).toHaveAttribute('href', '/\\evil.example/a.png');
  });
});

describe('Markdown: links', () => {
  it('renders an internal path with the LinkProvider’s component', () => {
    render(
      <LinkProvider component={TrueLink}>
        <Markdown>{'[docs](/docs)'}</Markdown>
      </LinkProvider>,
    );
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('data-router', 'true');
  });

  it('keeps a hash link in the tab', () => {
    render(
      <LinkProvider component={TrueLink}>
        <Markdown>{'[below](#below) and [docs](/docs)'}</Markdown>
      </LinkProvider>,
    );
    const below = screen.getByRole('link', { name: 'below' });
    expect(below).toHaveAttribute('href', '#below');
    expect(below).not.toHaveAttribute('target');
    expect(below).not.toHaveAttribute('data-router');
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('data-router', 'true');
  });

  it.each(['https://a.example', '//a.example', 'http:a.example'])(
    'opens `%s` in a new tab, and says so in its name',
    (url) => {
      render(
        <LinkProvider component={TrueLink}>
          <Markdown>{`[site](${url})`}</Markdown>
        </LinkProvider>,
      );
      const link = screen.getByRole('link', { name: 'site (opens in a new tab)' });
      expect(link).toHaveAttribute('href', url);
      expect(link).toHaveAttribute('target', '_blank');
      expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      expect(link).not.toHaveAttribute('data-router');
    },
  );

  it('takes the words for a link to another site from `labels`', () => {
    render(<Markdown labels={{ externalLink: 'new tab' }}>{'[site](https://a.example)'}</Markdown>);
    expect(screen.getByRole('link', { name: 'site (new tab)' })).toBeInTheDocument();
  });

  it.each(['mailto:a@b.example', 'tel:+15550100'])('renders `%s` as a plain link', (url) => {
    render(
      <LinkProvider component={TrueLink}>
        <Markdown>{`[write](${url})`}</Markdown>
      </LinkProvider>,
    );
    const link = screen.getByRole('link', { name: 'write' });
    expect(link).toHaveAttribute('href', url);
    expect(link).not.toHaveAttribute('target');
    expect(link).not.toHaveAttribute('data-router');
  });

  it('uses the nearest LinkProvider, so a page can give Markdown its own', () => {
    const { unmount } = render(
      <LinkProvider component={OuterLink}>
        <LinkProvider component={InnerLink}>
          <Markdown>{'[docs](/docs)'}</Markdown>
        </LinkProvider>
      </LinkProvider>,
    );
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('data-router', 'inner');
    unmount();
    render(
      <LinkProvider component={OuterLink}>
        <Markdown>{'[docs](/docs)'}</Markdown>
      </LinkProvider>,
    );
    expect(screen.getByRole('link', { name: 'docs' })).toHaveAttribute('data-router', 'outer');
  });
});

describe('Markdown: headings, footnotes and the rest', () => {
  it('renders `#` as an h2 by default, and at `headingLevel`', () => {
    const { rerender } = render(<Markdown>{'# Title'}</Markdown>);
    expect(screen.getByRole('heading', { name: 'Title' }).tagName).toBe('H2');
    rerender(<Markdown headingLevel={4}>{'# Title'}</Markdown>);
    expect(screen.getByRole('heading', { name: 'Title' }).tagName).toBe('H4');
    expect(screen.getByRole('heading', { name: 'Title' })).toHaveClass('text-h3');
  });

  it('never renders a heading below h6', () => {
    render(<Markdown headingLevel={4}>{'### Three\n\n###### Six'}</Markdown>);
    expect(screen.getByRole('heading', { name: 'Three' }).tagName).toBe('H6');
    expect(screen.getByRole('heading', { name: 'Six' }).tagName).toBe('H6');
  });

  it('gives two documents with footnotes no id in common, and links each within its own', () => {
    const { container } = render(
      <>
        <Markdown data-testid="first">{'One.[^a]\n\n[^a]: The first note.'}</Markdown>
        <Markdown data-testid="second">{'Two.[^a]\n\n[^a]: The second note.'}</Markdown>
      </>,
    );
    const ids = [...container.querySelectorAll('[id]')].map((element) => element.id);
    expect(ids).toHaveLength(6);
    expect(new Set(ids).size).toBe(ids.length);
    for (const testId of ['first', 'second']) {
      const doc = screen.getByTestId(testId);
      const reference = doc.querySelector('a[data-footnote-ref]');
      const back = doc.querySelector('a[data-footnote-backref]');
      const note = document.getElementById(reference!.getAttribute('href')!.slice(1));
      expect(doc).toContainElement(note);
      expect(note).toContainElement(back as HTMLElement);
      expect(document.getElementById(back!.getAttribute('href')!.slice(1))).toBe(reference);
      const label = document.getElementById(reference!.getAttribute('aria-describedby')!);
      expect(doc).toContainElement(label);
      expect(label).toHaveTextContent('Footnotes');
    }
  });

  it('takes the footnotes heading from `labels` and its level from `headingLevel`', () => {
    const { rerender } = render(
      <Markdown labels={{ footnotes: 'Notes', footnoteBack: 'Back to the text' }}>
        {'# Title\n\nOne.[^a]\n\n[^a]: A note.'}
      </Markdown>,
    );
    expect(screen.getByRole('heading', { name: 'Notes' }).tagName).toBe('H3');
    expect(screen.getByRole('link', { name: 'Back to the text 1' })).toBeInTheDocument();
    rerender(<Markdown headingLevel={5}>{'One.[^a]\n\n[^a]: A note.'}</Markdown>);
    expect(screen.getByRole('heading', { name: 'Footnotes' }).tagName).toBe('H6');
  });

  it('names the back links of two notes differently, by the number of each note', () => {
    render(<Markdown>{'One.[^a] Two.[^b]\n\n[^a]: The first.\n[^b]: The second.'}</Markdown>);
    const first = screen.getByRole('link', { name: 'Back to reference 1' });
    const second = screen.getByRole('link', { name: 'Back to reference 2' });
    expect(first.getAttribute('href')).not.toBe(second.getAttribute('href'));
    expect(screen.queryByRole('link', { name: 'Back to reference' })).toBeNull();
  });

  it('names the two back links of a note referenced twice differently, each leading to its own reference', () => {
    render(<Markdown>{'One.[^a] Again.[^a]\n\n[^a]: The note.'}</Markdown>);
    const first = screen.getByRole('link', { name: 'Back to reference 1' });
    const second = screen.getByRole('link', { name: 'Back to reference 1-2' });
    const references = document.querySelectorAll('a[data-footnote-ref]');
    expect(references).toHaveLength(2);
    expect(document.getElementById(first.getAttribute('href')!.slice(1))).toBe(references[0]);
    expect(document.getElementById(second.getAttribute('href')!.slice(1))).toBe(references[1]);
  });

  it('appends the numbers to a `footnoteBack` string from `labels`', () => {
    render(
      <Markdown labels={{ footnoteBack: 'Back to the text' }}>
        {'One.[^a] Again.[^a] Two.[^b]\n\n[^a]: The first.\n[^b]: The second.'}
      </Markdown>,
    );
    expect(screen.getByRole('link', { name: 'Back to the text 1' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the text 1-2' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Back to the text 2' })).toBeInTheDocument();
  });

  it('names each back link with a `footnoteBack` function, given the note’s number and the reference’s count', () => {
    const footnoteBack = vi.fn((reference: number, repeat: number) => `To ${reference}.${repeat}`);
    render(
      <Markdown labels={{ footnoteBack }}>
        {'One.[^a] Again.[^a] Two.[^b]\n\n[^a]: The first.\n[^b]: The second.'}
      </Markdown>,
    );
    expect(screen.getByRole('link', { name: 'To 1.1' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'To 1.2' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'To 2.1' })).toBeInTheDocument();
    expect(footnoteBack).toHaveBeenCalledWith(1, 2);
  });

  it('puts a table and a code block each in a named, focusable group', () => {
    render(<Markdown>{'| a |\n| - |\n| 1 |\n\n```ts\nlet a;\n```'}</Markdown>);
    const table = screen.getByRole('group', { name: 'Table' });
    expect(table).toHaveAttribute('tabindex', '0');
    // `relative` keeps a hidden label inside it from widening the page.
    expect(table).toHaveClass('overflow-x-auto', 'relative', 'focus-visible:outline-hidden');
    expect(table).toContainElement(screen.getByRole('table'));
    const code = screen.getByRole('group', { name: 'Code' });
    expect(code).toHaveAttribute('tabindex', '0');
    expect(code).toHaveTextContent('let a;');
    expect(screen.queryByRole('region')).toBeNull();
  });

  it('names the table and code groups from `labels`', () => {
    render(
      <Markdown labels={{ table: 'Data', code: 'Source' }}>
        {'| a |\n| - |\n| 1 |\n\n```ts\nlet a;\n```'}
      </Markdown>,
    );
    expect(screen.getByRole('group', { name: 'Data' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Source' })).toBeInTheDocument();
  });

  it('renders nothing for blank text', () => {
    const { container, rerender } = render(<Markdown>{''}</Markdown>);
    expect(container).toBeEmptyDOMElement();
    rerender(<Markdown>{'  \n'}</Markdown>);
    expect(container).toBeEmptyDOMElement();
    rerender(<Markdown>{'a'}</Markdown>);
    expect(container).not.toBeEmptyDOMElement();
  });

  it('renders on the server', () => {
    const html = renderToString(<Markdown>{EVERY_ELEMENT}</Markdown>);
    expect(html).toContain('Release notes');
    expect(html).toContain('<table');
  });

  it('does not render the text again when its parent renders again with the same props', () => {
    const chart = vi.fn<FenceRenderer>(({ code }) => <p>Chart of {code}</p>);
    const fences = { chart };
    function Parent({ text, tick }: { text: string; tick: number }) {
      return (
        <div data-tick={tick}>
          <Markdown fences={fences}>{text}</Markdown>
        </div>
      );
    }
    const text = '```chart\nsales\n```';
    const { rerender } = render(<Parent text={text} tick={0} />);
    expect(chart).toHaveBeenCalledTimes(1);
    rerender(<Parent text={text} tick={1} />);
    expect(chart).toHaveBeenCalledTimes(1);
    rerender(<Parent text={`${text}\n\nMore.`} tick={2} />);
    expect(chart).toHaveBeenCalledTimes(2);
    expect(screen.getByText('More.')).toBeInTheDocument();
  });

  it('has no accessibility violation in a document that uses every element', async () => {
    const { container } = render(
      <LinkProvider component={TrueLink}>
        <Markdown>{EVERY_ELEMENT}</Markdown>
      </LinkProvider>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no accessibility violation with two code blocks and two tables', async () => {
    const twice = '| a |\n| - |\n| 1 |\n\n```ts\nlet a;\n```\n\n';
    const { container } = render(<Markdown>{twice + twice}</Markdown>);
    expect(screen.getAllByRole('group', { name: 'Table' })).toHaveLength(2);
    expect(screen.getAllByRole('group', { name: 'Code' })).toHaveLength(2);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Markdown: text that would break the parser', () => {
  const hostile: [string, string][] = [
    ['5,000 nested quotes', '>'.repeat(5000)],
    ['a list nested 3,000 deep', '- '.repeat(3000) + 'a'],
    ['5,000 nested emphasis marks', '*'.repeat(5000) + 'a' + '*'.repeat(5000)],
  ];
  // The parser takes about a second on the nested list before it overflows the stack, and 37 to
  // 39 seconds on a CI runner with every package's tests running at once.
  const SLOW_PARSE = 120_000;

  it.each(hostile)(
    'renders %s as its raw text, and leaves the page standing',
    (_name, text) => {
      const { container } = render(
        <div>
          <Markdown>{text}</Markdown>
          <p>Still here</p>
        </div>,
      );
      const pre = container.querySelector('pre');
      expect(pre).toHaveAttribute('dir', 'auto');
      expect(pre!.textContent).toBe(text);
      expect(screen.getByText('Still here')).toBeInTheDocument();
    },
    SLOW_PARSE,
  );

  it.each(hostile)(
    'renders %s on the server without throwing',
    (_name, text) => {
      let html = '';
      expect(() => {
        html = renderToString(<Markdown>{text}</Markdown>);
      }).not.toThrow();
      expect(html).toContain('<pre dir="auto"');
    },
    SLOW_PARSE,
  );

  it('renders text nested more than 64 levels deep as its raw text', () => {
    const text = '>'.repeat(100) + ' a';
    const { container } = render(<Markdown>{text}</Markdown>);
    expect(container.querySelector('blockquote')).toBeNull();
    expect(container.querySelector('pre')!.textContent).toBe(text);
  });

  it('renders ten nested quotes as quotes', () => {
    const { container } = render(<Markdown>{'>'.repeat(10) + ' a'}</Markdown>);
    expect(container.querySelectorAll('blockquote')).toHaveLength(10);
    expect(container.querySelector('pre')).toBeNull();
  });

  it('renders the deepest nesting allowed, and one level more as its raw text', () => {
    // Each quote is one more ancestor, and the paragraph inside the last one one more again, so
    // the text of 62 nested quotes has exactly 64 ancestors, and that of 63 has 65.
    const deepest = '>'.repeat(62) + ' a';
    const { container, rerender } = render(<Markdown>{deepest}</Markdown>);
    expect(container.querySelectorAll('blockquote')).toHaveLength(62);
    expect(container.querySelector('pre')).toBeNull();
    const tooDeep = '>'.repeat(63) + ' a';
    rerender(<Markdown>{tooDeep}</Markdown>);
    expect(container.querySelector('blockquote')).toBeNull();
    expect(container.querySelector('pre')!.textContent).toBe(tooDeep);
  });
});

describe('Markdown: fences', () => {
  it('renders a fence as a CodeBlock labelled with its language', () => {
    render(<Markdown>{'```ts\nconst a = 1;\n```'}</Markdown>);
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent('const a = 1;');
    expect(screen.getByText('ts')).toBeInTheDocument();
  });

  it('renders a fence whose language is in `fences` with its renderer', () => {
    const chart = vi.fn<FenceRenderer>(() => <p>A chart</p>);
    render(<Markdown fences={{ chart }}>{'```chart wide\na\nb\n```'}</Markdown>);
    expect(chart).toHaveBeenCalledWith({ code: 'a\nb', language: 'chart', meta: 'wide' });
    expect(screen.getByText('A chart')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Code' })).toBeNull();
  });

  it('does not match a language that differs only in case', () => {
    const chart = vi.fn<FenceRenderer>(() => <p>A chart</p>);
    render(<Markdown fences={{ chart }}>{'```Chart\na\n```'}</Markdown>);
    expect(chart).not.toHaveBeenCalled();
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent('a');
    expect(screen.getByText('Chart')).toBeInTheDocument();
  });

  it.each(['constructor', 'toString', '__proto__'])(
    'renders a fence named `%s`, a name every object has, as a code block when `fences` is set',
    (language) => {
      const chart = vi.fn<FenceRenderer>(() => <p>A chart</p>);
      expect(() =>
        render(<Markdown fences={{ chart }}>{`\`\`\`${language}\nlet a;\n\`\`\``}</Markdown>),
      ).not.toThrow();
      expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent('let a;');
      expect(screen.getByText(language)).toBeInTheDocument();
      expect(chart).not.toHaveBeenCalled();
    },
  );

  it('renders an unclosed fence', () => {
    render(<Markdown>{'```ts\nlet a;'}</Markdown>);
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent('let a;');
  });

  it('renders every code block no other key names with the `*` renderer', () => {
    const star = vi.fn<FenceRenderer>(({ code }) => <p>Star {code}</p>);
    const chart = vi.fn<FenceRenderer>(({ code }) => <p>Chart {code}</p>);
    render(
      <Markdown fences={{ '*': star, chart }}>
        {'```ts\nlet a;\n```\n\n```\nplain\n```\n\n```chart\nsales\n```'}
      </Markdown>,
    );
    expect(star).toHaveBeenCalledWith({ code: 'let a;', language: 'ts', meta: undefined });
    expect(star).toHaveBeenCalledWith({ code: 'plain', language: '', meta: undefined });
    expect(star).toHaveBeenCalledTimes(2);
    expect(chart).toHaveBeenCalledTimes(1);
    expect(chart).toHaveBeenCalledWith({ code: 'sales', language: 'chart', meta: undefined });
    expect(screen.getByText('Star let a;')).toBeInTheDocument();
    expect(screen.getByText('Chart sales')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Code' })).toBeNull();
  });
});

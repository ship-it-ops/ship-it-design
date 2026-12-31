import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { Markdown, MarkdownField, MarkdownProvider, type FenceRenderer } from './index';

const IMAGE = '![A diagram](/a.png)';
const TABLE = '| Name |\n| :--- |\n| a |';
const CODE = '```ts\nlet a;\n```';
const CHART = '```chart\nsales\n```';

describe('MarkdownProvider: defaults', () => {
  it('sets every setting a Markdown leaves out', () => {
    const { container } = render(
      <MarkdownProvider
        headingLevel={4}
        size="sm"
        images={false}
        transformUrl={(url) => `/base${url}`}
        fences={{ chart: ({ code }) => <p>Chart {code}</p> }}
        labels={{ table: 'Tableau' }}
      >
        <Markdown>{['# Title', IMAGE, TABLE, CHART].join('\n\n')}</Markdown>
      </MarkdownProvider>,
    );
    expect(screen.getByRole('heading', { level: 4, name: 'Title' })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('text-body-sm');
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByRole('link', { name: 'A diagram' })).toHaveAttribute('href', '/base/a.png');
    expect(screen.getByText('Chart sales')).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Tableau' })).toBeInTheDocument();
  });

  it('leaves the defaults of Markdown in place for what it does not set', () => {
    const { container } = render(
      <MarkdownProvider>
        <Markdown>{['# Title', IMAGE, TABLE, CODE].join('\n\n')}</Markdown>
      </MarkdownProvider>,
    );
    expect(screen.getByRole('heading', { level: 2, name: 'Title' })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('text-body');
    expect(screen.getByRole('img', { name: 'A diagram' })).toHaveAttribute('src', '/a.png');
    expect(screen.getByRole('group', { name: 'Table' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Code' })).toBeInTheDocument();
  });

  it('gives way to each prop of the Markdown', () => {
    const { container } = render(
      <MarkdownProvider
        headingLevel={4}
        size="sm"
        images={false}
        transformUrl={(url) => `/outer${url}`}
        fences={{ chart: () => <p>Provider chart</p> }}
      >
        <Markdown
          headingLevel={3}
          size="md"
          images
          transformUrl={(url) => `/own${url}`}
          fences={{ chart: () => <p>Own chart</p> }}
        >
          {['# Title', IMAGE, CHART].join('\n\n')}
        </Markdown>
      </MarkdownProvider>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Title' })).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass('text-body');
    expect(screen.getByRole('img', { name: 'A diagram' })).toHaveAttribute('src', '/own/a.png');
    expect(screen.getByText('Own chart')).toBeInTheDocument();
    expect(screen.queryByText('Provider chart')).toBeNull();
  });

  it('keeps its other labels when the Markdown gives one', () => {
    render(
      <MarkdownProvider labels={{ table: 'Tableau', code: 'Extrait' }}>
        <Markdown labels={{ code: 'Exemple' }}>{`${TABLE}\n\n${CODE}`}</Markdown>
      </MarkdownProvider>,
    );
    expect(screen.getByRole('group', { name: 'Tableau' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Exemple' })).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: 'Extrait' })).toBeNull();
  });
});

describe('MarkdownProvider: nested', () => {
  it('shows the settings of the outer provider for each one the inner leaves out', () => {
    render(
      <MarkdownProvider
        headingLevel={4}
        images={false}
        labels={{ table: 'Tableau', code: 'Code 1' }}
      >
        <MarkdownProvider headingLevel={3} images={undefined} labels={{ code: 'Code 2' }}>
          <Markdown>{['# Title', IMAGE, TABLE, CODE].join('\n\n')}</Markdown>
        </MarkdownProvider>
      </MarkdownProvider>,
    );
    expect(screen.getByRole('heading', { level: 3, name: 'Title' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'A diagram' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Tableau' })).toBeInTheDocument();
    expect(screen.getByRole('group', { name: 'Code 2' })).toBeInTheDocument();
  });

  it('replaces the outer fences whole', () => {
    render(
      <MarkdownProvider fences={{ chart: () => <p>Outer chart</p> }}>
        <MarkdownProvider fences={{ ts: ({ code }) => <p>Inner {code}</p> }}>
          <Markdown>{`${CODE}\n\n${CHART}`}</Markdown>
        </MarkdownProvider>
      </MarkdownProvider>,
    );
    expect(screen.getByText('Inner let a;')).toBeInTheDocument();
    expect(screen.queryByText('Outer chart')).toBeNull();
    expect(screen.getByRole('group', { name: 'Code' })).toHaveTextContent('sales');
  });
});

describe('MarkdownProvider: rendering', () => {
  it('draws a Markdown again when a setting changes, not when its children do', () => {
    const chart = vi.fn<FenceRenderer>(() => <p>A chart</p>);
    const fences = { chart };
    const tree = (note: string, table: string) => (
      <MarkdownProvider fences={fences} labels={{ table }}>
        <p>{note}</p>
        <Markdown>{`${CHART}\n\n${TABLE}`}</Markdown>
      </MarkdownProvider>
    );
    const { rerender } = render(tree('One', 'Table 1'));
    expect(chart).toHaveBeenCalledTimes(1);
    rerender(tree('Two', 'Table 1'));
    expect(screen.getByText('Two')).toBeInTheDocument();
    expect(chart).toHaveBeenCalledTimes(1);
    rerender(tree('Two', 'Table 2'));
    expect(screen.getByRole('group', { name: 'Table 2' })).toBeInTheDocument();
  });
});

describe('MarkdownProvider: MarkdownField', () => {
  it('sets the defaults of the preview', async () => {
    const user = userEvent.setup();
    render(
      <MarkdownProvider images={false} labels={{ table: 'Tableau' }}>
        <MarkdownField aria-label="Notes" defaultValue={`${IMAGE}\n\n${TABLE}`} />
      </MarkdownProvider>,
    );
    await user.click(screen.getByRole('tab', { name: 'Preview' }));
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByRole('link', { name: 'A diagram' })).toHaveAttribute('href', '/a.png');
    expect(screen.getByRole('group', { name: 'Tableau' })).toBeInTheDocument();
  });
});

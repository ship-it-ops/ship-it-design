import { render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { descriptionListColumns } from './description-list-columns';
import { DescriptionItem, DescriptionList } from './DescriptionList';

afterEach(() => {
  vi.restoreAllMocks();
});

/** The `<dl>` a render produced. */
function listOf(container: HTMLElement): HTMLElement {
  return container.firstElementChild as HTMLElement;
}

describe('descriptionListColumns', () => {
  it('returns the grid template for one column', () => {
    expect(descriptionListColumns(1, '10rem')).toBe(
      'repeat(auto-fill, minmax(min(100%, max(10rem, calc((100% - 0px) / 1))), 1fr))',
    );
  });

  it('returns the grid template for two columns', () => {
    expect(descriptionListColumns(2, '10rem')).toBe(
      'repeat(auto-fill, minmax(min(100%, max(10rem, calc((100% - 24px) / 2))), 1fr))',
    );
  });

  it('returns the grid template for three columns', () => {
    expect(descriptionListColumns(3, '10rem')).toBe(
      'repeat(auto-fill, minmax(min(100%, max(10rem, calc((100% - 48px) / 3))), 1fr))',
    );
  });

  it('returns the grid template for four columns', () => {
    expect(descriptionListColumns(4, '18rem')).toBe(
      'repeat(auto-fill, minmax(min(100%, max(18rem, calc((100% - 72px) / 4))), 1fr))',
    );
  });
});

describe('DescriptionList', () => {
  it('renders a dl whose items are a div holding one dt and then one dd', () => {
    const { container } = render(
      <DescriptionList>
        <DescriptionItem term="Status">Active</DescriptionItem>
        <DescriptionItem term="Owner">Ada</DescriptionItem>
      </DescriptionList>,
    );
    const list = listOf(container);
    expect(list.tagName).toBe('DL');

    const items = Array.from(list.children);
    expect(items).toHaveLength(2);
    for (const item of items) {
      expect(item.tagName).toBe('DIV');
      expect(Array.from(item.children).map((child) => child.tagName)).toEqual(['DT', 'DD']);
    }
    expect(items[0]!.children[0]).toHaveTextContent('Status');
    expect(items[0]!.children[1]).toHaveTextContent('Active');
    expect(items[1]!.children[0]).toHaveTextContent('Owner');
    expect(items[1]!.children[1]).toHaveTextContent('Ada');

    expect(screen.getAllByRole('term').map((term) => term.textContent)).toEqual([
      'Status',
      'Owner',
    ]);
    expect(screen.getAllByRole('definition').map((value) => value.textContent)).toEqual([
      'Active',
      'Ada',
    ]);
  });

  describe('grid template', () => {
    it.each([1, 2, 3, 4] as const)(
      'sets the template for %i columns, stacked, from the helper with 10rem',
      (columns) => {
        const { container } = render(
          <DescriptionList columns={columns}>
            <DescriptionItem term="Status">Active</DescriptionItem>
          </DescriptionList>,
        );
        expect(listOf(container).style.gridTemplateColumns).toBe(
          descriptionListColumns(columns, '10rem'),
        );
      },
    );

    it.each([1, 2, 3, 4] as const)(
      'sets the template for %i columns, inline, from the helper with 18rem',
      (columns) => {
        const { container } = render(
          <DescriptionList columns={columns} layout="inline">
            <DescriptionItem term="Status">Active</DescriptionItem>
          </DescriptionList>,
        );
        expect(listOf(container).style.gridTemplateColumns).toBe(
          descriptionListColumns(columns, '18rem'),
        );
      },
    );

    it('uses one column and 10rem by default', () => {
      const { container } = render(
        <DescriptionList>
          <DescriptionItem term="Status">Active</DescriptionItem>
        </DescriptionList>,
      );
      expect(listOf(container).style.gridTemplateColumns).toBe(
        'repeat(auto-fill, minmax(min(100%, max(10rem, calc((100% - 0px) / 1))), 1fr))',
      );
    });

    it("uses the caller's minItemWidth in either layout", () => {
      const { container, rerender } = render(
        <DescriptionList columns={3} minItemWidth="12rem">
          <DescriptionItem term="Status">Active</DescriptionItem>
        </DescriptionList>,
      );
      expect(listOf(container).style.gridTemplateColumns).toBe(descriptionListColumns(3, '12rem'));

      rerender(
        <DescriptionList columns={3} layout="inline" minItemWidth="12rem">
          <DescriptionItem term="Status">Active</DescriptionItem>
        </DescriptionList>,
      );
      expect(listOf(container).style.gridTemplateColumns).toBe(descriptionListColumns(3, '12rem'));
    });

    it("keeps the caller's style, which wins over the template", () => {
      const { container, rerender } = render(
        <DescriptionList columns={2} style={{ color: 'red' }}>
          <DescriptionItem term="Status">Active</DescriptionItem>
        </DescriptionList>,
      );
      const list = listOf(container);
      expect(list.style.color).toBe('red');
      expect(list.style.gridTemplateColumns).toBe(descriptionListColumns(2, '10rem'));

      rerender(
        <DescriptionList columns={2} style={{ gridTemplateColumns: '1fr 2fr' }}>
          <DescriptionItem term="Status">Active</DescriptionItem>
        </DescriptionList>,
      );
      expect(list.style.gridTemplateColumns).toBe('1fr 2fr');
    });
  });

  describe('empty values', () => {
    it.each([
      ['null', null],
      ['undefined', undefined],
      ['false', false],
      ['an empty string', ''],
    ])('shows a dash for %s', (_label, value) => {
      render(
        <DescriptionList>
          <DescriptionItem term="Owner">{value}</DescriptionItem>
        </DescriptionList>,
      );
      expect(screen.getByRole('definition')).toHaveTextContent(/^—$/);
    });

    it('shows a dash for an item given no children', () => {
      render(
        <DescriptionList>
          <DescriptionItem term="Owner" />
        </DescriptionList>,
      );
      expect(screen.getByRole('definition')).toHaveTextContent(/^—$/);
    });

    it('shows a value of 0 and a value of text, not the dash', () => {
      render(
        <DescriptionList>
          <DescriptionItem term="Errors">{0}</DescriptionItem>
          <DescriptionItem term="Status">Active</DescriptionItem>
        </DescriptionList>,
      );
      const [errors, status] = screen.getAllByRole('definition');
      expect(errors).toHaveTextContent(/^0$/);
      expect(status).toHaveTextContent(/^Active$/);
      expect(screen.queryByText('—')).not.toBeInTheDocument();
    });

    it('shows the list’s empty in place of the dash', () => {
      render(
        <DescriptionList empty="None">
          <DescriptionItem term="Owner">{null}</DescriptionItem>
        </DescriptionList>,
      );
      expect(screen.getByRole('definition')).toHaveTextContent(/^None$/);
      expect(screen.queryByText('—')).not.toBeInTheDocument();
    });

    it('falls back to the dash for an item outside a list', () => {
      render(
        <dl>
          <DescriptionItem term="Owner">{null}</DescriptionItem>
        </dl>,
      );
      expect(screen.getByRole('definition')).toHaveTextContent(/^—$/);
    });
  });

  describe('layout', () => {
    it('stacks the term above its value by default', () => {
      render(
        <DescriptionList>
          <DescriptionItem term="Status" data-testid="item">
            Active
          </DescriptionItem>
        </DescriptionList>,
      );
      const item = screen.getByTestId('item');
      expect(item).toHaveClass('flex-col');
      expect(item).not.toHaveClass('flex-wrap');
      expect(screen.getByRole('term')).not.toHaveClass('w-[8rem]');
    });

    it('puts the term beside its value with layout="inline"', () => {
      render(
        <DescriptionList layout="inline">
          <DescriptionItem term="Status" data-testid="item">
            Active
          </DescriptionItem>
        </DescriptionList>,
      );
      const item = screen.getByTestId('item');
      expect(item).toHaveClass('flex-wrap');
      expect(item).not.toHaveClass('flex-col');
      expect(screen.getByRole('term')).toHaveClass('w-[8rem]', 'shrink-0');
      expect(screen.getByRole('definition')).toHaveClass('min-w-[10rem]', 'flex-1');
    });

    it('stacks an item outside a list', () => {
      render(
        <dl>
          <DescriptionItem term="Status" data-testid="item">
            Active
          </DescriptionItem>
        </dl>,
      );
      expect(screen.getByTestId('item')).toHaveClass('flex-col');
    });
  });

  it('makes an item with span="full" take the whole row', () => {
    render(
      <DescriptionList columns={2}>
        <DescriptionItem term="Notes" span="full" data-testid="full">
          Long text
        </DescriptionItem>
        <DescriptionItem term="Status" data-testid="cell">
          Active
        </DescriptionItem>
      </DescriptionList>,
    );
    expect(screen.getByTestId('full')).toHaveClass('col-span-full');
    expect(screen.getByTestId('cell')).not.toHaveClass('col-span-full');
  });

  it('forwards refs to the dl and to the item’s div', () => {
    const listRef = createRef<HTMLDListElement>();
    const itemRef = createRef<HTMLDivElement>();
    const { container } = render(
      <DescriptionList ref={listRef}>
        <DescriptionItem ref={itemRef} term="Status">
          Active
        </DescriptionItem>
      </DescriptionList>,
    );
    const list = listOf(container);
    expect(listRef.current).toBe(list);
    expect(itemRef.current).toBe(list.firstElementChild);
    expect(itemRef.current?.tagName).toBe('DIV');
  });

  it('merges className on the list and on the item', () => {
    const { container } = render(
      <DescriptionList className="custom-list">
        <DescriptionItem term="Status" className="custom-item">
          Active
        </DescriptionItem>
      </DescriptionList>,
    );
    const list = listOf(container);
    expect(list).toHaveClass('grid', 'custom-list');
    expect(list.firstElementChild).toHaveClass('flex', 'min-w-0', 'custom-item');
  });

  it.each(['stacked', 'inline'] as const)(
    'has no accessibility violations in the %s layout',
    async (layout) => {
      const { container } = render(
        <DescriptionList layout={layout} columns={3}>
          <DescriptionItem term="Status">Active</DescriptionItem>
          <DescriptionItem term="Owner">Ada</DescriptionItem>
          <DescriptionItem term="Notes" span="full">
            {null}
          </DescriptionItem>
        </DescriptionList>,
      );
      expect(await axe(container)).toHaveNoViolations();
    },
  );
});

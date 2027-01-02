import { IconGlyph } from '@ship-it-ui/icons';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, forwardRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Drawer } from '../../components/Dialog';
import { DirectionProvider } from '../../components/DirectionProvider';
import { Anchor, LinkProvider, type LinkComponentProps } from '../../components/LinkProvider';
import { isQuietFocus } from '../../utils/quiet-focus';
import { TAP_AREA } from '../../utils/tap-area';

import { DataTable, type DataTableColumn, type DataTableProps } from './DataTable';
import { DataTableSortSelect } from './DataTableSortSelect';

interface Row {
  id: string;
  name: string;
  owner: string;
  deploys: number;
}

const rows: Row[] = [
  { id: '1', name: 'payment-webhook-v2', owner: 'Payments', deploys: 2.3 },
  { id: '2', name: 'ledger-core', owner: 'Payments', deploys: 0.8 },
  { id: '3', name: 'notify-dispatch', owner: 'Platform', deploys: 4.1 },
];

const columns: DataTableColumn<Row>[] = [
  { key: 'name', header: 'Name', accessor: (r) => r.name },
  { key: 'owner', header: 'Owner', accessor: (r) => r.owner },
  { key: 'deploys', header: 'Deploys/d', accessor: (r) => r.deploys, align: 'right' },
];

function getRowOrder() {
  return screen
    .getAllByRole('row')
    .slice(1) // skip header
    .map((row) => within(row).queryByText(/payment|ledger|notify/)?.textContent ?? '');
}

interface ValueRow {
  id: string;
  value: string | number | null | undefined;
}

const valueColumns: DataTableColumn<ValueRow>[] = [
  { key: 'id', header: 'Row', cell: (r) => r.id },
  { key: 'value', header: 'Value', accessor: (r) => r.value },
];

/** Renders one row per value, ids `row-0`, `row-1`, … in input order; returns the sort button. */
function renderValues(values: ReadonlyArray<ValueRow['value']>) {
  const data = values.map((value, i) => ({ id: `row-${i}`, value }));
  const view = render(<DataTable data={data} columns={valueColumns} rowKey={(r) => r.id} />);
  return { ...view, sortButton: screen.getByRole('button', { name: 'Value' }) };
}

/** Each body row as `[row id, value cell text]`, top to bottom. */
function getValueRows() {
  return screen
    .getAllByRole('row')
    .slice(1) // skip header
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent),
    );
}

function getValueTexts() {
  return getValueRows().map(([, value]) => value);
}

/** Records the address of every link followed. */
const navigate = vi.fn<(href: string) => void>();

/** A router link that records the navigation and, like a router, stops the page load. */
const RecordingLink = forwardRef<HTMLAnchorElement, LinkComponentProps>(function RecordingLink(
  { href, onClick, children, ...props },
  ref,
) {
  return (
    <a
      ref={ref}
      href={href}
      {...props}
      onClick={(event) => {
        onClick?.(event);
        event.preventDefault();
        navigate(href);
      }}
    >
      {children}
    </a>
  );
});

/** Renders the services table with a link to `/services/<id>` on each row. */
function renderLinked(props: Partial<DataTableProps<Row>> = {}) {
  return render(
    <LinkProvider component={RecordingLink}>
      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        rowHref={(r) => `/services/${r.id}`}
        {...props}
      />
    </LinkProvider>,
  );
}

/** The body row at `index`, counted from 0 below the header. */
function bodyRow(index: number) {
  return screen.getAllByRole('row')[index + 1]!;
}

/** The cells of the body row at `index`. */
function bodyCells(index: number) {
  return within(bodyRow(index)).getAllByRole('cell');
}

describe('DataTable', () => {
  it('renders rows', () => {
    render(<DataTable data={rows} columns={columns} rowKey={(r) => r.id} />);
    expect(screen.getByText('payment-webhook-v2')).toBeInTheDocument();
    expect(screen.getByText('ledger-core')).toBeInTheDocument();
  });

  it('sorts ascending then descending then unsorted on header click', async () => {
    render(<DataTable data={rows} columns={columns} rowKey={(r) => r.id} />);
    const headerButton = screen.getByRole('button', { name: /Deploys\/d/ });
    await userEvent.click(headerButton);
    expect(getRowOrder()).toEqual(['ledger-core', 'payment-webhook-v2', 'notify-dispatch']);
    await userEvent.click(headerButton);
    expect(getRowOrder()).toEqual(['notify-dispatch', 'payment-webhook-v2', 'ledger-core']);
    await userEvent.click(headerButton);
    expect(getRowOrder()).toEqual(['payment-webhook-v2', 'ledger-core', 'notify-dispatch']);
  });

  it('keeps blank values last when sorted ascending and descending', async () => {
    const { sortButton } = renderValues(['beta', '', 'alpha', undefined, 'gamma']);
    await userEvent.click(sortButton);
    expect(getValueRows()).toEqual([
      ['row-2', 'alpha'],
      ['row-0', 'beta'],
      ['row-4', 'gamma'],
      ['row-1', ''],
      ['row-3', ''],
    ]);
    await userEvent.click(sortButton);
    expect(getValueRows()).toEqual([
      ['row-4', 'gamma'],
      ['row-0', 'beta'],
      ['row-2', 'alpha'],
      ['row-1', ''],
      ['row-3', ''],
    ]);
  });

  it('sorts numeric text by its value', async () => {
    const { sortButton } = renderValues(['9', '10', '2']);
    await userEvent.click(sortButton);
    expect(getValueTexts()).toEqual(['2', '9', '10']);
    await userEvent.click(sortButton);
    expect(getValueTexts()).toEqual(['10', '9', '2']);
  });

  it('sorts decimal and negative numeric text by its value', async () => {
    const { sortButton } = renderValues(['2.5', '-5', '10', '2.45', '-10']);
    await userEvent.click(sortButton);
    expect(getValueTexts()).toEqual(['-10', '-5', '2.45', '2.5', '10']);
  });

  it('compares runs of digits inside text as whole numbers', async () => {
    const { sortButton } = renderValues(['Unit 10', 'Unit 9', 'Unit 2']);
    await userEvent.click(sortButton);
    expect(getValueTexts()).toEqual(['Unit 2', 'Unit 9', 'Unit 10']);
  });

  // A plain number and other text used to be compared as text, while two plain numbers compared
  // by value: 1.10 before 1.5 (by value), 1.5 before 1.7-beta and 1.7-beta before 1.10 (as text).
  // That is a circle, so the order depended on the order the rows arrived in.
  it.each([
    [['1.10', '1.5', '1.7-beta']],
    [['1.10', '1.7-beta', '1.5']],
    [['1.5', '1.10', '1.7-beta']],
    [['1.5', '1.7-beta', '1.10']],
    [['1.7-beta', '1.10', '1.5']],
    [['1.7-beta', '1.5', '1.10']],
  ])(
    'puts plain numbers before other text, whatever order the rows arrive in: %j',
    async (values) => {
      const { sortButton } = renderValues(values);
      await userEvent.click(sortButton);
      expect(getValueTexts()).toEqual(['1.10', '1.5', '1.7-beta']);
      await userEvent.click(sortButton);
      expect(getValueTexts()).toEqual(['1.7-beta', '1.5', '1.10']);
    },
  );

  it('puts negative numbers before text that starts with a minus sign', async () => {
    const { sortButton } = renderValues(['-7x', '-5', '-10']);
    await userEvent.click(sortButton);
    expect(getValueTexts()).toEqual(['-10', '-5', '-7x']);
  });

  it('orders a lowercase word before its capitalised form, as before', async () => {
    const { sortButton } = renderValues(['Apple', 'banana', 'apple']);
    await userEvent.click(sortButton);
    expect(getValueTexts()).toEqual(['apple', 'Apple', 'banana']);
  });

  it('keeps null, undefined and NaN numbers last in both directions and prints nothing for them', async () => {
    const { container, sortButton } = renderValues([3, null, 1, undefined, 2, Number.NaN]);
    await userEvent.click(sortButton);
    expect(getValueRows()).toEqual([
      ['row-2', '1'],
      ['row-4', '2'],
      ['row-0', '3'],
      ['row-1', ''],
      ['row-3', ''],
      ['row-5', ''],
    ]);
    await userEvent.click(sortButton);
    expect(getValueRows()).toEqual([
      ['row-0', '3'],
      ['row-4', '2'],
      ['row-2', '1'],
      ['row-1', ''],
      ['row-3', ''],
      ['row-5', ''],
    ]);
    expect(container.textContent).not.toMatch(/null|undefined|NaN/);
  });

  it('exposes aria-sort on the active column', async () => {
    render(<DataTable data={rows} columns={columns} rowKey={(r) => r.id} />);
    await userEvent.click(screen.getByRole('button', { name: /Name/ }));
    expect(screen.getByRole('columnheader', { name: /Name/ })).toHaveAttribute(
      'aria-sort',
      'ascending',
    );
  });

  it('sortable headers are keyboard-operable', async () => {
    const onSortChange = vi.fn();
    render(
      <DataTable data={rows} columns={columns} rowKey={(r) => r.id} onSortChange={onSortChange} />,
    );
    const headerButton = screen.getByRole('button', { name: /Name/ });
    headerButton.focus();
    expect(headerButton).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    expect(onSortChange).toHaveBeenCalledWith({ key: 'name', direction: 'asc' });
    await userEvent.keyboard(' ');
    expect(onSortChange).toHaveBeenLastCalledWith({ key: 'name', direction: 'desc' });
  });

  it('selects rows individually', async () => {
    const onChange = vi.fn();
    render(
      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        selectable
        onSelectionChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select row 2' }));
    expect(onChange).toHaveBeenCalled();
    const set = onChange.mock.calls.at(-1)![0] as Set<string>;
    expect(set.has('2')).toBe(true);
  });

  it('select-all toggles all rows', async () => {
    const onChange = vi.fn();
    render(
      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        selectable
        onSelectionChange={onChange}
      />,
    );
    await userEvent.click(screen.getByRole('checkbox', { name: 'Select all rows' }));
    const set = onChange.mock.calls.at(-1)![0] as Set<string>;
    expect(set.size).toBe(3);
  });

  it('select-all is indeterminate when only some rows are selected', () => {
    render(
      <DataTable
        data={rows}
        columns={columns}
        rowKey={(r) => r.id}
        selectable
        defaultSelected={['1']}
      />,
    );
    const allCheckbox = screen.getByRole('checkbox', {
      name: 'Select all rows',
    }) as HTMLInputElement;
    expect(allCheckbox.indeterminate).toBe(true);
  });

  it('renders the empty state when data is empty', () => {
    render(
      <DataTable data={[]} columns={columns} rowKey={(r: Row) => r.id} emptyState="No services" />,
    );
    expect(screen.getByText('No services')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <DataTable data={rows} columns={columns} rowKey={(r) => r.id} selectable />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('hideBelow', () => {
    const responsiveColumns: DataTableColumn<Row>[] = [
      { key: 'name', header: 'Name', accessor: (r) => r.name },
      { key: 'owner', header: 'Owner', accessor: (r) => r.owner, hideBelow: 'md' },
    ];

    it('hides the header cell and every body cell of the column below its breakpoint', () => {
      render(<DataTable data={rows} columns={responsiveColumns} rowKey={(r) => r.id} />);

      expect(screen.getByRole('columnheader', { name: 'Owner' })).toHaveClass(
        'hidden',
        'md:table-cell',
      );
      const bodyRows = screen.getAllByRole('row').slice(1); // skip header
      expect(bodyRows).toHaveLength(rows.length);
      for (const row of bodyRows) {
        const [, ownerCell] = within(row).getAllByRole('cell');
        expect(ownerCell).toHaveClass('hidden', 'md:table-cell');
      }
    });

    it('leaves a column without it visible at every width', () => {
      render(<DataTable data={rows} columns={responsiveColumns} rowKey={(r) => r.id} />);

      const nameCells = [
        screen.getByRole('columnheader', { name: 'Name' }),
        ...screen
          .getAllByRole('row')
          .slice(1) // skip header
          .map((row) => within(row).getAllByRole('cell')[0]!),
      ];
      expect(nameCells).toHaveLength(rows.length + 1);
      for (const cell of nameCells) {
        expect(cell).not.toHaveClass('hidden');
        expect(cell).not.toHaveClass('md:table-cell');
      }
    });
  });

  describe('overflow="scroll"', () => {
    const plainColumns: DataTableColumn<Row>[] = [
      { key: 'name', header: 'Name', cell: (r) => r.name },
      { key: 'owner', header: 'Owner', cell: (r) => r.owner },
    ];

    function renderScrolling(props: Partial<DataTableProps<Row>> = {}) {
      return render(
        <DataTable
          data={rows}
          columns={plainColumns}
          rowKey={(r) => r.id}
          caption="Services"
          overflow="scroll"
          {...props}
        />,
      );
    }

    /** The box around the table that scrolls. */
    const scrollerOf = (table: HTMLElement) => table.parentElement!;

    // jsdom has no layout. Only the scroller is asked for these.
    let scrollWidth = 0;
    beforeEach(() => {
      scrollWidth = 1280;
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => scrollWidth);
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(320);
    });
    afterEach(() => {
      vi.restoreAllMocks();
    });

    it('puts the table in a scroller, in an element that may be narrower than the table', () => {
      const { container } = renderScrolling();
      const scroller = scrollerOf(screen.getByRole('table'));
      expect(scroller).toHaveClass('relative', 'overflow-x-auto');
      expect(scroller.parentElement).toBe(container.firstElementChild);
      expect(scroller.parentElement).toHaveClass('w-full', 'min-w-0');
    });

    it('leaves room in the scroller for a focus ring, but not at its end edge', () => {
      renderScrolling();
      const scroller = scrollerOf(screen.getByRole('table'));
      expect(scroller).toHaveClass('-my-[3px]', '-ms-[3px]', 'py-[3px]', 'ps-[3px]');
      expect(scroller.className).not.toMatch(/(^|\s)(-me-|-mx-|-m-)/);
    });

    it('is a Tab stop named by the caption while it overflows and holds nothing to focus', async () => {
      const { container } = renderScrolling();
      const scroller = screen.getByRole('group', { name: 'Services' });
      expect(scroller).toBe(scrollerOf(screen.getByRole('table')));
      await userEvent.tab();
      expect(scroller).toHaveFocus();
      expect(await axe(container)).toHaveNoViolations();
    });

    it('is called "Table" without a caption', () => {
      renderScrolling({ caption: undefined });
      expect(screen.getByRole('group', { name: 'Table' })).toHaveAttribute('tabindex', '0');
    });

    it('is no Tab stop when it holds a sort button', async () => {
      const { container } = renderScrolling({ columns });
      const scroller = scrollerOf(screen.getByRole('table'));
      expect(scroller).toHaveClass('overflow-x-auto');
      expect(scroller).not.toHaveAttribute('tabindex');
      expect(screen.queryByRole('group')).toBeNull();
      await userEvent.tab();
      expect(screen.getByRole('button', { name: 'Name' })).toHaveFocus();
      expect(await axe(container)).toHaveNoViolations();
    });

    it('is no Tab stop when the table fits', () => {
      scrollWidth = 320;
      renderScrolling();
      const scroller = scrollerOf(screen.getByRole('table'));
      expect(scroller).toHaveClass('overflow-x-auto');
      expect(scroller).not.toHaveAttribute('tabindex');
      expect(scroller).not.toHaveAttribute('role');
    });

    it('keeps ref and className on the table, and puts scrollerClassName on the scroller', () => {
      const ref = createRef<HTMLTableElement>();
      render(
        <DataTable
          ref={ref}
          data={rows}
          columns={plainColumns}
          rowKey={(r) => r.id}
          overflow="scroll"
          className="min-w-[80rem]"
          scrollerClassName="max-h-[320px]"
        />,
      );
      const table = screen.getByRole('table');
      expect(ref.current).toBe(table);
      expect(table).toHaveClass('min-w-[80rem]');
      expect(table).not.toHaveClass('max-h-[320px]');
      expect(scrollerOf(table)).toHaveClass('max-h-[320px]', 'overflow-x-auto');
      expect(scrollerOf(table)).not.toHaveClass('min-w-[80rem]');
    });

    it('scrolls a focused row link clear of a sticky header', () => {
      const { rerender } = renderScrolling({ stickyHeader: true });
      expect(scrollerOf(screen.getByRole('table'))).toHaveClass('scroll-pt-[52px]');
      rerender(
        <DataTable data={rows} columns={plainColumns} rowKey={(r) => r.id} overflow="scroll" />,
      );
      expect(scrollerOf(screen.getByRole('table'))).not.toHaveClass('scroll-pt-[52px]');
    });

    it("sticks the header to the scroller's edge, over the room for the focus ring", () => {
      renderScrolling({ stickyHeader: true });
      const [headerRow] = screen.getAllByRole('row');
      expect(headerRow!.parentElement).toHaveClass('sticky', '-top-[3px]');
      expect(headerRow!.parentElement).not.toHaveClass('top-0');
    });

    it('adds no element, id or class without it', () => {
      const { container } = renderScrolling({
        overflow: undefined,
        scrollerClassName: 'max-h-[320px]',
        stickyHeader: true,
      });
      const table = screen.getByRole('table', { name: 'Services' });
      expect(container.firstElementChild).toBe(table);
      expect(table).toHaveAttribute('class', 'text-body-sm relative w-full border-collapse');
      expect(screen.getByText('Services')).not.toHaveAttribute('id');
      expect(table.querySelector('thead')).toHaveAttribute(
        'class',
        'bg-panel-2 z-raised sticky top-0',
      );
    });
  });

  describe('sortSelect', () => {
    const responsiveColumns: DataTableColumn<Row>[] = [
      { key: 'name', header: 'Name', accessor: (r) => r.name },
      { key: 'owner', header: 'Owner', accessor: (r) => r.owner, hideBelow: 'sm' },
      {
        key: 'deploys',
        header: 'Deploys/d',
        accessor: (r) => r.deploys,
        hideBelow: 'md',
        sortLabels: { asc: 'Fewest deploys', desc: 'Most deploys' },
      },
    ];

    function renderWithSelect(props: Partial<DataTableProps<Row>> = {}) {
      return render(
        <DataTable
          data={rows}
          columns={responsiveColumns}
          rowKey={(r) => r.id}
          caption="Services"
          sortSelect
          {...props}
        />,
      );
    }

    /** The row that holds the select and the direction button. */
    const selectRow = () => screen.getByRole('combobox', { name: 'Sort by' }).parentElement!;

    async function choose(label: string) {
      await userEvent.click(screen.getByRole('combobox', { name: 'Sort by' }));
      await userEvent.click(await screen.findByRole('option', { name: label }));
    }

    it('sorts the rows by a hidden column, with no sort state from the caller', async () => {
      const onSortChange = vi.fn();
      renderWithSelect({ onSortChange });
      await choose('Most deploys');
      expect(getRowOrder()).toEqual(['notify-dispatch', 'payment-webhook-v2', 'ledger-core']);
      expect(onSortChange.mock.calls).toEqual([[{ key: 'deploys', direction: 'desc' }]]);
      expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Most deploys');
    });

    it('follows a sort made from a header', async () => {
      renderWithSelect();
      await userEvent.click(screen.getByRole('button', { name: 'Name' }));
      expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Name');
    });

    it('shows a controlled sort and leaves changing it to the caller', async () => {
      const onSortChange = vi.fn();
      renderWithSelect({ sort: { key: 'deploys', direction: 'asc' }, onSortChange });
      expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Fewest deploys');
      await choose('Most deploys');
      expect(onSortChange.mock.calls).toEqual([[{ key: 'deploys', direction: 'desc' }]]);
      expect(getRowOrder()).toEqual(['ledger-core', 'payment-webhook-v2', 'notify-dispatch']);
    });

    it.each(['sm', 'md', 'lg', 'xl'] as const)(
      'is hidden from %s up when that is the widest hideBelow of a sortable column',
      (hideBelow) => {
        renderWithSelect({
          columns: [
            { key: 'name', header: 'Name', accessor: (r) => r.name, hideBelow },
            { key: 'owner', header: 'Owner', accessor: (r) => r.owner, hideBelow: 'sm' },
          ],
        });
        expect(selectRow()).toHaveClass(`${hideBelow}:hidden`, 'mb-[12px]');
        expect(selectRow().className.match(/\S*hidden/g)).toEqual([`${hideBelow}:hidden`]);
      },
    );

    it('does not count the hideBelow of a column that cannot sort', () => {
      renderWithSelect({
        columns: [
          ...responsiveColumns,
          { key: 'status', header: 'Status', cell: () => 'ok', hideBelow: 'xl' },
        ],
      });
      expect(selectRow()).toHaveClass('md:hidden');
      expect(selectRow()).not.toHaveClass('xl:hidden');
    });

    it('is not rendered when no sortable column has hideBelow', () => {
      renderWithSelect({
        columns: [
          { key: 'name', header: 'Name', accessor: (r) => r.name },
          { key: 'owner', header: 'Owner', cell: (r) => r.owner, hideBelow: 'md' },
        ],
      });
      expect(screen.getByRole('table', { name: 'Services' })).toBeInTheDocument();
      expect(screen.queryByRole('combobox')).toBeNull();
    });

    it('is not rendered, and nothing wraps the table, without the prop', () => {
      const { container } = renderWithSelect({ sortSelect: undefined });
      expect(screen.queryByRole('combobox')).toBeNull();
      expect(container.firstElementChild).toBe(screen.getByRole('table'));
    });

    it('sits above the table, outside the box that scrolls', () => {
      const { container } = renderWithSelect({ overflow: 'scroll' });
      const scroller = screen.getByRole('table').parentElement!;
      expect(scroller).toHaveClass('overflow-x-auto');
      expect(selectRow().nextElementSibling).toBe(scroller);
      expect(selectRow().parentElement).toBe(container.firstElementChild);
    });

    it('sits above the table in an element of its own without overflow="scroll"', () => {
      const { container } = renderWithSelect();
      expect(container.firstElementChild).toHaveClass('w-full', 'min-w-0');
      expect(selectRow().nextElementSibling).toBe(screen.getByRole('table'));
    });

    it('has no a11y violations', async () => {
      const { container } = renderWithSelect();
      expect(screen.getByRole('combobox', { name: 'Sort by' })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('row links', () => {
    afterEach(() => {
      navigate.mockClear();
      vi.restoreAllMocks();
    });

    it("puts a link to the row's address in the first cell of each row, and nowhere else", () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      renderLinked();
      rows.forEach((row, index) => {
        const [nameCell] = bodyCells(index);
        expect(within(nameCell!).getByRole('link', { name: row.name })).toHaveAttribute(
          'href',
          `/services/${row.id}`,
        );
        expect(within(bodyRow(index)).getAllByRole('link')).toHaveLength(1);
      });
      expect(warn).not.toHaveBeenCalled();
    });

    it('keeps the row a plain table row, reached by its link with Tab', async () => {
      const user = userEvent.setup();
      renderLinked();
      const row = bodyRow(0);
      expect(row).toHaveClass('cursor-pointer');
      expect(row).not.toHaveAttribute('role');
      expect(row).not.toHaveAttribute('tabindex');
      // The three sortable header buttons come first.
      await user.tab();
      await user.tab();
      await user.tab();
      expect(screen.getByRole('button', { name: 'Deploys/d' })).toHaveFocus();
      await user.tab();
      expect(within(row).getByRole('link', { name: 'payment-webhook-v2' })).toHaveFocus();
    });

    it('puts the link in the first column without hideBelow', () => {
      renderLinked({ columns: [{ ...columns[0]!, hideBelow: 'md' }, ...columns.slice(1)] });
      const [nameCell, ownerCell] = bodyCells(0);
      expect(within(nameCell!).queryByRole('link')).toBeNull();
      expect(within(ownerCell!).getByRole('link', { name: 'Payments' })).toHaveAttribute(
        'href',
        '/services/1',
      );
    });

    it('puts the link in the column rowLinkColumn names', () => {
      renderLinked({ rowLinkColumn: 'deploys' });
      const [nameCell, , deploysCell] = bodyCells(0);
      expect(within(nameCell!).queryByRole('link')).toBeNull();
      expect(within(deploysCell!).getByRole('link', { name: '2.3' })).toHaveAttribute(
        'href',
        '/services/1',
      );
    });

    it('follows the link once when another cell of the row is clicked', async () => {
      const user = userEvent.setup();
      renderLinked();
      await user.click(within(bodyRow(1)).getByText('Payments'));
      expect(navigate.mock.calls).toEqual([['/services/2']]);
    });

    it('follows the link once, not twice, when the link itself is clicked', async () => {
      const user = userEvent.setup();
      renderLinked();
      await user.click(screen.getByRole('link', { name: 'ledger-core' }));
      expect(navigate.mock.calls).toEqual([['/services/2']]);
    });

    it('leaves a row whose rowHref returns undefined as an ordinary row', async () => {
      const user = userEvent.setup();
      renderLinked({ rowHref: (r) => (r.id === '2' ? undefined : `/services/${r.id}`) });
      expect(within(bodyRow(0)).getByRole('link')).toHaveAttribute('href', '/services/1');
      const plainRow = bodyRow(1);
      expect(within(plainRow).queryByRole('link')).toBeNull();
      expect(plainRow).not.toHaveClass('cursor-pointer');
      await user.click(within(plainRow).getByText('ledger-core'));
      expect(navigate).not.toHaveBeenCalled();
    });

    it('gives a row whose link cell is blank no link and no row click, and keeps the other rows linked', async () => {
      const user = userEvent.setup();
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const data = ['alpha', null, '', undefined, Number.NaN].map((value, i) => ({
        id: `row-${i}`,
        value,
      }));
      const { container } = render(
        <LinkProvider component={RecordingLink}>
          <DataTable
            data={data}
            columns={valueColumns}
            rowKey={(r) => r.id}
            rowHref={(r) => `/values/${r.id}`}
            rowLinkColumn="value"
          />
        </LinkProvider>,
      );
      const linkedRow = bodyRow(0);
      expect(within(linkedRow).getByRole('link', { name: 'alpha' })).toHaveAttribute(
        'href',
        '/values/row-0',
      );
      expect(linkedRow).toHaveClass('cursor-pointer');
      for (const index of [1, 2, 3, 4]) {
        const blankRow = bodyRow(index);
        expect(within(blankRow).queryByRole('link')).toBeNull();
        expect(blankRow).not.toHaveClass('cursor-pointer');
      }
      expect(container.querySelectorAll('[data-row-link]')).toHaveLength(1);
      await user.click(within(bodyRow(1)).getByText('row-1'));
      expect(navigate).not.toHaveBeenCalled();
      expect(warn).not.toHaveBeenCalled();
      expect(await axe(container)).toHaveNoViolations();
    });

    it('treats a link cell whose cell renders null, undefined, false or an empty string as blank', () => {
      const labels: ReactNode[] = ['alpha', null, undefined, false, ''];
      const labelColumns: DataTableColumn<{ id: string; label: ReactNode }>[] = [
        { key: 'label', header: 'Label', cell: (r) => r.label },
        { key: 'id', header: 'Row', cell: (r) => r.id },
      ];
      render(
        <LinkProvider component={RecordingLink}>
          <DataTable
            data={labels.map((label, i) => ({ id: `row-${i}`, label }))}
            columns={labelColumns}
            rowKey={(r) => r.id}
            rowHref={(r) => `/labels/${r.id}`}
          />
        </LinkProvider>,
      );
      expect(within(bodyRow(0)).getByRole('link', { name: 'alpha' })).toBeInTheDocument();
      for (const index of [1, 2, 3, 4]) {
        const blankRow = bodyRow(index);
        expect(within(blankRow).queryByRole('link')).toBeNull();
        expect(blankRow).not.toHaveClass('cursor-pointer');
      }
    });

    it('adds no link, class or attribute to a table without rowHref', () => {
      const { container } = render(
        <DataTable data={rows} columns={columns} rowKey={(r) => r.id} selectable />,
      );
      expect(screen.queryByRole('link')).toBeNull();
      expect(container.querySelector('[data-row-link], [data-row-select]')).toBeNull();
      for (const row of screen.getAllByRole('row')) expect(row).not.toHaveClass('cursor-pointer');
    });

    it("focuses the row's link when another cell is clicked", async () => {
      const user = userEvent.setup();
      renderLinked();
      await user.click(within(bodyRow(0)).getByText('Payments'));
      expect(within(bodyRow(0)).getByRole('link')).toHaveFocus();
    });

    describe('does not follow the link', () => {
      /** Renders a selectable linked table; returns its selection spy. */
      function renderSelectable(props: Partial<DataTableProps<Row>> = {}) {
        const onSelectionChange = vi.fn();
        renderLinked({ selectable: true, onSelectionChange, ...props });
        // The row does have a link, so a missing navigation below is the handler's doing.
        expect(within(bodyRow(0)).getByRole('link')).toBeInTheDocument();
        return onSelectionChange;
      }

      it("for a click on the row's selection checkbox, which selects only that row", async () => {
        const user = userEvent.setup();
        const onSelectionChange = renderSelectable();
        await user.click(screen.getByRole('checkbox', { name: 'Select row 1' }));
        expect(navigate).not.toHaveBeenCalled();
        expect(onSelectionChange.mock.calls).toEqual([[new Set(['1'])]]);
      });

      it("for a click on the checkbox's label, which selects only that row", async () => {
        const user = userEvent.setup();
        const onSelectionChange = renderSelectable();
        await user.click(screen.getByRole('checkbox', { name: 'Select row 1' }).closest('label')!);
        expect(navigate).not.toHaveBeenCalled();
        expect(onSelectionChange.mock.calls).toEqual([[new Set(['1'])]]);
      });

      it('for a click on the selection cell beside the checkbox', async () => {
        const user = userEvent.setup();
        const onSelectionChange = renderSelectable();
        const selectCell = screen.getByRole('checkbox', { name: 'Select row 1' }).closest('td')!;
        await user.click(selectCell);
        expect(navigate).not.toHaveBeenCalled();
        expect(onSelectionChange).not.toHaveBeenCalled();
      });

      it('for a click on a button in a cell', async () => {
        const user = userEvent.setup();
        const onRestart = vi.fn();
        const withButton: DataTableColumn<Row>[] = [
          ...columns,
          {
            key: 'actions',
            header: 'Actions',
            cell: (r) => (
              <button type="button" onClick={() => onRestart(r.id)}>
                {`Restart ${r.name}`}
              </button>
            ),
          },
        ];
        const onSelectionChange = renderSelectable({ columns: withButton });
        await user.click(screen.getByRole('button', { name: 'Restart payment-webhook-v2' }));
        expect(onRestart.mock.calls).toEqual([['1']]);
        expect(navigate).not.toHaveBeenCalled();
        expect(onSelectionChange).not.toHaveBeenCalled();
      });

      it('for a click on an element portalled out of a cell', async () => {
        const user = userEvent.setup();
        const withPortal: DataTableColumn<Row>[] = [
          ...columns,
          {
            key: 'menu',
            header: 'Menu',
            cell: (r) => createPortal(<div>{`Menu for ${r.name}`}</div>, document.body),
          },
        ];
        const onSelectionChange = renderSelectable({ columns: withPortal });
        const portalled = screen.getByText('Menu for payment-webhook-v2');
        expect(bodyRow(0)).not.toContainElement(portalled);
        await user.click(portalled);
        expect(navigate).not.toHaveBeenCalled();
        expect(onSelectionChange).not.toHaveBeenCalled();
      });

      it.each(['Meta', 'Control', 'Shift', 'Alt'])(
        'for a click with the %s key held',
        async (key) => {
          const user = userEvent.setup();
          const onSelectionChange = renderSelectable();
          await user.keyboard(`{${key}>}`);
          await user.click(within(bodyRow(0)).getByText('Payments'));
          await user.keyboard(`{/${key}}`);
          expect(navigate).not.toHaveBeenCalled();
          expect(within(bodyRow(0)).getByRole('link')).not.toHaveFocus();
          expect(onSelectionChange).not.toHaveBeenCalled();
        },
      );

      it('for a click while text is selected', async () => {
        const user = userEvent.setup();
        const onSelectionChange = renderSelectable();
        vi.spyOn(window, 'getSelection').mockReturnValue({
          toString: () => 'payment-webhook',
        } as Selection);
        await user.click(within(bodyRow(0)).getByText('Payments'));
        expect(navigate).not.toHaveBeenCalled();
        expect(within(bodyRow(0)).getByRole('link')).not.toHaveFocus();
        expect(onSelectionChange).not.toHaveBeenCalled();
      });
    });

    describe('development warnings', () => {
      function spyOnWarn() {
        return vi.spyOn(console, 'warn').mockImplementation(() => {});
      }

      it('warns once when every column has hideBelow, and links the first column', () => {
        const warn = spyOnWarn();
        const allHidden = columns.map((col) => ({ ...col, hideBelow: 'md' as const }));
        const { rerender } = renderLinked({ columns: allHidden });
        rerender(
          <LinkProvider component={RecordingLink}>
            <DataTable
              data={rows}
              columns={allHidden}
              rowKey={(r) => r.id}
              rowHref={(r) => `/services/${r.id}`}
            />
          </LinkProvider>,
        );
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]![0]).toMatch(/hideBelow/);
        const [nameCell] = bodyCells(0);
        expect(within(nameCell!).getByRole('link')).toHaveAttribute('href', '/services/1');
      });

      it('warns once when rowLinkColumn names no column, and links the default cell', () => {
        const warn = spyOnWarn();
        renderLinked({ rowLinkColumn: 'missing' });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]![0]).toMatch(/"missing"/);
        const [nameCell] = bodyCells(0);
        expect(within(nameCell!).getByRole('link')).toHaveAttribute('href', '/services/1');
      });

      it('warns once when rowLinkColumn names a column with hideBelow, and still links it', () => {
        const warn = spyOnWarn();
        renderLinked({
          columns: [columns[0]!, { ...columns[1]!, hideBelow: 'md' }, columns[2]!],
          rowLinkColumn: 'owner',
        });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]![0]).toMatch(/"owner"/);
        const [, ownerCell] = bodyCells(0);
        expect(within(ownerCell!).getByRole('link', { name: 'Payments' })).toBeInTheDocument();
      });

      it("warns once when the link column's cell renders a link of its own", () => {
        const warn = spyOnWarn();
        // React reports the invalid nesting on console.error as well; this test checks the table's warning.
        vi.spyOn(console, 'error').mockImplementation(() => {});
        renderLinked({
          columns: [
            {
              key: 'name',
              header: 'Name',
              cell: (r) => <Anchor href={`/owners/${r.owner}`}>{r.name}</Anchor>,
            },
            ...columns.slice(1),
          ],
        });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]![0]).toMatch(/link inside a link/);
      });

      it.each<[string, (row: Row) => ReactNode]>([
        ['an aria-hidden icon', () => <IconGlyph name="sort" />],
        ['an image with empty alt text', () => <img src="data:," alt="" />],
      ])("warns once when the link column's cell renders only %s", (_, cell) => {
        const warn = spyOnWarn();
        const iconFirst: DataTableColumn<Row>[] = [
          { key: 'icon', header: 'Icon', cell },
          ...columns,
        ];
        const { container, rerender } = renderLinked({ columns: iconFirst });
        rerender(
          <LinkProvider component={RecordingLink}>
            <DataTable
              data={rows}
              columns={iconFirst}
              rowKey={(r) => r.id}
              rowHref={(r) => `/services/${r.id}`}
            />
          </LinkProvider>,
        );
        // The content is an element, so the table renders the links; only the DOM shows they are empty.
        expect(container.querySelectorAll('[data-row-link]')).toHaveLength(rows.length);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]![0]).toMatch(/no name/);
        expect(warn.mock.calls[0]![0]).toMatch(/rowLinkColumn/);
      });

      it.each<[string, (row: Row) => ReactNode]>([
        ['an image with alt text', (r) => <img src="data:," alt={r.name} />],
        ['an element with aria-label', (r) => <svg role="img" aria-label={r.name} />],
      ])('does not warn when a row link is named by %s', (_, cell) => {
        const warn = spyOnWarn();
        renderLinked({ columns: [{ key: 'icon', header: 'Icon', cell }, ...columns] });
        expect(
          within(bodyRow(0)).getByRole('link', { name: 'payment-webhook-v2' }),
        ).toBeInTheDocument();
        expect(warn).not.toHaveBeenCalled();
      });
    });

    it('has no a11y violations in a selectable table with row links', async () => {
      const { container } = renderLinked({ selectable: true, defaultSelected: ['2'] });
      expect(screen.getAllByRole('link')).toHaveLength(rows.length);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('onRowOpen', () => {
    afterEach(() => {
      navigate.mockClear();
      vi.restoreAllMocks();
    });

    /** Renders the services table with rows that open; returns the spy. */
    function renderOpenable(props: Partial<DataTableProps<Row>> = {}) {
      const onRowOpen = vi.fn<(row: Row) => void>();
      const view = render(
        <DataTable
          data={rows}
          columns={columns}
          rowKey={(r) => r.id}
          onRowOpen={onRowOpen}
          {...props}
        />,
      );
      return { onRowOpen, ...view };
    }

    it('puts a button in the first cell of each row, and nowhere else', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      renderOpenable();
      rows.forEach((row, index) => {
        const [nameCell] = bodyCells(index);
        expect(within(nameCell!).getByRole('button', { name: row.name })).toHaveAttribute(
          'type',
          'button',
        );
        expect(within(bodyRow(index)).getAllByRole('button')).toHaveLength(1);
        expect(bodyRow(index)).toHaveClass('cursor-pointer');
        expect(bodyRow(index)).not.toHaveAttribute('role');
        expect(bodyRow(index)).not.toHaveAttribute('tabindex');
      });
      expect(screen.queryByRole('link')).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    });

    it('puts the button in the column rowLinkColumn names', () => {
      renderOpenable({ rowLinkColumn: 'deploys' });
      const [nameCell, , deploysCell] = bodyCells(0);
      expect(within(nameCell!).queryByRole('button')).toBeNull();
      expect(within(deploysCell!).getByRole('button', { name: '2.3' })).toBeInTheDocument();
    });

    it("looks like a row link and keeps the cell's alignment", () => {
      renderOpenable();
      // A button centres its own text unless told to take its parent's alignment.
      expect(screen.getByRole('button', { name: 'ledger-core' })).toHaveClass(
        'text-inherit',
        'hover:underline',
        'focus-visible:ring-[3px]',
        '[text-align:inherit]',
        'max-w-full',
        'align-top',
        'cursor-pointer',
      );
    });

    it('calls onRowOpen once with the row when another cell is clicked', async () => {
      const user = userEvent.setup();
      const { onRowOpen } = renderOpenable();
      await user.click(within(bodyRow(1)).getByText('Payments'));
      expect(onRowOpen.mock.calls).toEqual([[rows[1]]]);
    });

    it('calls onRowOpen once, not twice, when the button itself is clicked', async () => {
      const user = userEvent.setup();
      const { onRowOpen } = renderOpenable();
      await user.click(screen.getByRole('button', { name: 'ledger-core' }));
      expect(onRowOpen.mock.calls).toEqual([[rows[1]]]);
    });

    it('calls onRowOpen once for Enter on the button', async () => {
      const user = userEvent.setup();
      const { onRowOpen } = renderOpenable();
      screen.getByRole('button', { name: 'ledger-core' }).focus();
      await user.keyboard('{Enter}');
      expect(onRowOpen.mock.calls).toEqual([[rows[1]]]);
    });

    it('focuses the button quietly before it opens the row, without scrolling to it', async () => {
      const user = userEvent.setup();
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      const seen: Array<Element | null> = [];
      renderOpenable({ onRowOpen: () => seen.push(document.activeElement) });
      const button = screen.getByRole('button', { name: 'ledger-core' });
      const quiet: boolean[] = [];
      button.addEventListener('focus', () => quiet.push(isQuietFocus(button)));
      await user.click(within(bodyRow(1)).getByText('Payments'));
      expect(seen).toEqual([button]);
      expect(quiet).toEqual([true]);
      expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: false });
    });

    it('focuses the button without a ring for a click on it that did not focus it', () => {
      const seen: Array<Element | null> = [];
      renderOpenable({ onRowOpen: () => seen.push(document.activeElement) });
      const button = screen.getByRole('button', { name: 'ledger-core' });
      const focus = vi.spyOn(button, 'focus');
      // Safari does not focus a button on a mouse click; `userEvent` does, so
      // the click is dispatched by hand.
      fireEvent.click(button, { detail: 1 });
      expect(seen).toEqual([button]);
      expect(focus.mock.calls).toEqual([[{ preventScroll: true, focusVisible: false }]]);
    });

    it('leaves the ring to the browser for a programmatic click on the button', () => {
      renderOpenable();
      const button = screen.getByRole('button', { name: 'ledger-core' });
      const focus = vi.spyOn(button, 'focus');
      button.click();
      expect(focus.mock.calls).toEqual([[{ preventScroll: true }]]);
    });

    it('does not focus the button again when it has focus already', async () => {
      const user = userEvent.setup();
      const { onRowOpen } = renderOpenable();
      const button = screen.getByRole('button', { name: 'ledger-core' });
      button.focus();
      const focus = vi.spyOn(button, 'focus');
      await user.keyboard('{Enter}');
      expect(onRowOpen).toHaveBeenCalledTimes(1);
      expect(focus).not.toHaveBeenCalled();
    });

    it.each<[string, () => HTMLElement]>([
      ['another cell', () => within(bodyRow(1)).getByText('Payments')],
      ['the button', () => screen.getByRole('button', { name: 'ledger-core' })],
    ])(
      "returns focus to the row's button when a drawer opened by a click on %s closes",
      async (_, target) => {
        const user = userEvent.setup();
        function Openable() {
          const [opened, setOpened] = useState<Row | null>(null);
          return (
            <>
              <DataTable data={rows} columns={columns} rowKey={(r) => r.id} onRowOpen={setOpened} />
              <Drawer
                open={opened !== null}
                onOpenChange={(open) => !open && setOpened(null)}
                title="Service"
              >
                {opened?.name}
              </Drawer>
            </>
          );
        }
        render(<Openable />);
        await user.click(target());
        expect(screen.getByRole('dialog', { name: 'Service' })).toHaveTextContent('ledger-core');
        await user.keyboard('{Escape}');
        expect(screen.queryByRole('dialog')).toBeNull();
        await waitFor(() =>
          expect(screen.getByRole('button', { name: 'ledger-core' })).toHaveFocus(),
        );
      },
    );

    it('gives a row whose cell is blank no button and no row click', async () => {
      const user = userEvent.setup();
      const onRowOpen = vi.fn();
      const data = [
        { id: 'row-0', value: 'alpha' },
        { id: 'row-1', value: null },
      ];
      render(
        <DataTable
          data={data}
          columns={valueColumns}
          rowKey={(r) => r.id}
          onRowOpen={onRowOpen}
          rowLinkColumn="value"
        />,
      );
      expect(within(bodyRow(0)).getByRole('button', { name: 'alpha' })).toBeInTheDocument();
      expect(within(bodyRow(1)).queryByRole('button')).toBeNull();
      expect(bodyRow(1)).not.toHaveClass('cursor-pointer');
      await user.click(within(bodyRow(1)).getByText('row-1'));
      expect(onRowOpen).not.toHaveBeenCalled();
    });

    describe('does not open the row', () => {
      /** Fails when the row opened or its button took focus. */
      function expectNotOpened(onRowOpen: ReturnType<typeof renderOpenable>['onRowOpen']) {
        const button = within(bodyRow(0)).getByRole('button', { name: 'payment-webhook-v2' });
        expect(onRowOpen).not.toHaveBeenCalled();
        expect(button).not.toHaveFocus();
      }

      it('for a click on the selection checkbox or on the cell around it', async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        const { onRowOpen } = renderOpenable({ selectable: true, onSelectionChange });
        const checkbox = screen.getByRole('checkbox', { name: 'Select row 1' });
        await user.click(checkbox);
        expect(onSelectionChange.mock.calls).toEqual([[new Set(['1'])]]);
        await user.click(checkbox.closest('td')!);
        expect(onSelectionChange).toHaveBeenCalledTimes(1);
        expectNotOpened(onRowOpen);
      });

      it("for a click on the checkbox's label, which selects the row", async () => {
        const user = userEvent.setup();
        const onSelectionChange = vi.fn();
        const { onRowOpen } = renderOpenable({ selectable: true, onSelectionChange });
        await user.click(screen.getByRole('checkbox', { name: 'Select row 1' }).closest('label')!);
        expect(onSelectionChange.mock.calls).toEqual([[new Set(['1'])]]);
        expectNotOpened(onRowOpen);
      });

      it('for a click on a control in a cell', async () => {
        const user = userEvent.setup();
        const onRestart = vi.fn();
        const { onRowOpen } = renderOpenable({
          columns: [
            ...columns,
            {
              key: 'actions',
              header: 'Actions',
              cell: (r) => (
                <button type="button" onClick={() => onRestart(r.id)}>
                  {`Restart ${r.name}`}
                </button>
              ),
            },
          ],
        });
        await user.click(screen.getByRole('button', { name: 'Restart payment-webhook-v2' }));
        expect(onRestart.mock.calls).toEqual([['1']]);
        expectNotOpened(onRowOpen);
      });

      it.each(['name', 'owner'])(
        'for a click on an element portalled out of the %s cell',
        async (key) => {
          const user = userEvent.setup();
          const { onRowOpen } = renderOpenable({
            columns: columns.map((col) =>
              col.key === key
                ? {
                    ...col,
                    cell: (r: Row) => (
                      <>
                        {r.name}
                        {createPortal(<div>{`Tip for ${r.name}`}</div>, document.body)}
                      </>
                    ),
                  }
                : col,
            ),
          });
          await user.click(screen.getByText('Tip for payment-webhook-v2'));
          expectNotOpened(onRowOpen);
        },
      );

      it.each(['Meta', 'Control', 'Shift', 'Alt'])(
        'for a click with the %s key held',
        async (key) => {
          const user = userEvent.setup();
          const { onRowOpen } = renderOpenable();
          await user.keyboard(`{${key}>}`);
          await user.click(within(bodyRow(0)).getByText('Payments'));
          await user.keyboard(`{/${key}}`);
          expectNotOpened(onRowOpen);
        },
      );

      it('for a click while text is selected', async () => {
        const user = userEvent.setup();
        const { onRowOpen } = renderOpenable();
        vi.spyOn(window, 'getSelection').mockReturnValue({
          toString: () => 'payment-webhook',
        } as Selection);
        await user.click(within(bodyRow(0)).getByText('Payments'));
        expectNotOpened(onRowOpen);
      });
    });

    describe('development warnings', () => {
      function spyOnWarn() {
        return vi.spyOn(console, 'warn').mockImplementation(() => {});
      }

      it('warns once when rowHref is passed too, and renders the links', async () => {
        const user = userEvent.setup();
        const warn = spyOnWarn();
        const onRowOpen = vi.fn();
        const table = (
          <LinkProvider component={RecordingLink}>
            <DataTable
              data={rows}
              columns={columns}
              rowKey={(r) => r.id}
              rowHref={(r) => (r.id === '2' ? undefined : `/services/${r.id}`)}
              onRowOpen={onRowOpen}
            />
          </LinkProvider>
        );
        const { rerender } = render(table);
        rerender(table);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]![0]).toMatch(/`rowHref` and `onRowOpen`/);
        expect(within(bodyRow(0)).getByRole('link', { name: 'payment-webhook-v2' })).toBeVisible();
        // A row without an address does not fall back to opening.
        for (const index of [0, 1]) {
          expect(within(bodyRow(index)).queryByRole('button')).toBeNull();
          await user.click(within(bodyRow(index)).getByText('Payments'));
        }
        expect(navigate.mock.calls).toEqual([['/services/1']]);
        expect(onRowOpen).not.toHaveBeenCalled();
      });

      it.each<[string, Partial<DataTableProps<Row>>, RegExp]>([
        [
          'every column has hideBelow',
          { columns: columns.map((col) => ({ ...col, hideBelow: 'md' as const })) },
          /hideBelow.*row buttons/,
        ],
        ['rowLinkColumn names no column', { rowLinkColumn: 'missing' }, /"missing".*row buttons/],
        [
          'rowLinkColumn names a column with hideBelow',
          {
            columns: [columns[0]!, { ...columns[1]!, hideBelow: 'md' }],
            rowLinkColumn: 'owner',
          },
          /"owner".*row buttons/,
        ],
        [
          'a row button shows no text',
          {
            columns: [
              { key: 'icon', header: 'Icon', cell: () => <IconGlyph name="sort" /> },
              ...columns,
            ],
          },
          /row button shows no text/,
        ],
      ])('warns once, about buttons, when %s', (_, props, message) => {
        const warn = spyOnWarn();
        renderOpenable(props);
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]![0]).toMatch(message);
      });

      it.each<[string, (row: Row) => ReactNode]>([
        ['a link', (r) => <a href={`/owners/${r.owner}`}>{r.name}</a>],
        ['a button', (r) => <button type="button">{r.name}</button>],
      ])("warns once when the button column's cell renders %s of its own", (_, cell) => {
        const warn = spyOnWarn();
        // React reports the invalid nesting on console.error as well; this test checks the table's warning.
        vi.spyOn(console, 'error').mockImplementation(() => {});
        renderOpenable({ columns: [{ key: 'name', header: 'Name', cell }, ...columns.slice(1)] });
        expect(warn).toHaveBeenCalledTimes(1);
        expect(warn.mock.calls[0]![0]).toMatch(/row button contains a link or another button/);
      });

      it('does not warn about a button inside a row link', () => {
        const warn = spyOnWarn();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        renderLinked({
          columns: [
            { key: 'name', header: 'Name', cell: (r) => <button type="button">{r.name}</button> },
            ...columns.slice(1),
          ],
        });
        expect(warn).not.toHaveBeenCalled();
      });
    });

    it('has no a11y violations in a selectable table', async () => {
      const { container } = renderOpenable({ selectable: true, defaultSelected: ['2'] });
      expect(screen.getByRole('button', { name: 'ledger-core' })).toBeInTheDocument();
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('loading', () => {
    afterEach(() => vi.restoreAllMocks());

    /** Two real rows, which a loading table must not show. */
    const twoRows = rows.slice(0, 2);

    /** The body rows, below the header row. */
    function bodyRows() {
      return screen.getAllByRole('row').slice(1);
    }

    it('keeps the header and shows five placeholder rows in place of the rows and the empty state', () => {
      render(<DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} loading />);
      for (const name of ['Name', 'Owner', 'Deploys/d']) {
        expect(screen.getByRole('columnheader', { name })).toBeInTheDocument();
      }
      const placeholders = bodyRows();
      expect(placeholders).toHaveLength(5);
      for (const row of placeholders) expect(within(row).getAllByRole('cell')).toHaveLength(3);
      for (const text of ['payment-webhook-v2', 'ledger-core', 'Payments', '2.3', '0.8']) {
        expect(screen.queryByText(text)).toBeNull();
      }
      expect(screen.queryByText('No data')).toBeNull();
      expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
    });

    it('shows as many placeholder rows as loadingRows, and none for 0, under the header', () => {
      const { rerender } = render(
        <DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} loading loadingRows={2} />,
      );
      expect(bodyRows()).toHaveLength(2);
      rerender(
        <DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} loading loadingRows={0} />,
      );
      expect(screen.getAllByRole('row')).toHaveLength(1);
      expect(screen.getByRole('columnheader', { name: 'Name' })).toBeInTheDocument();
    });

    it('gives each placeholder row an empty selection cell, with the loading label in the first', () => {
      render(
        <DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} selectable loading />,
      );
      const placeholders = bodyRows();
      expect(placeholders).toHaveLength(5);
      for (const row of placeholders) {
        expect(within(row).getAllByRole('cell')).toHaveLength(4);
        expect(within(row).queryByRole('checkbox')).toBeNull();
      }
      const [selectCell, nameCell] = within(placeholders[0]!).getAllByRole('cell');
      expect(within(selectCell!).getByText('Reading your world.')).toBeInTheDocument();
      expect(within(nameCell!).queryByText('Reading your world.')).toBeNull();
      expect(screen.getAllByText('Reading your world.')).toHaveLength(1);
    });

    it('hides every placeholder bar from assistive technology, with no status in the table', () => {
      render(
        <DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} selectable loading />,
      );
      const table = screen.getByRole('table');
      expect(within(table).queryAllByRole('status', { hidden: true })).toHaveLength(0);
      for (const row of bodyRows()) {
        // The first cell is the selection cell, which belongs to no column.
        const [, ...columnCells] = within(row).getAllByRole('cell');
        expect(columnCells).toHaveLength(columns.length);
        for (const cell of columnCells) {
          expect(cell.querySelector('[aria-hidden="true"]')).not.toBeNull();
        }
      }
    });

    it('hides the loading label visually', () => {
      render(<DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} loading />);
      expect(screen.getByText('Reading your world.')).toHaveStyle({ position: 'absolute' });
    });

    it('pushes the placeholder bar to the right in a right-aligned column only', () => {
      render(<DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} loading />);
      for (const row of bodyRows()) {
        // `name` is start-aligned by default and `deploys` is right-aligned.
        const [nameCell, , deploysCell] = within(row).getAllByRole('cell');
        expect(nameCell!.querySelector('[aria-hidden="true"]')).not.toHaveClass('ml-auto');
        expect(deploysCell!.querySelector('[aria-hidden="true"]')).toHaveClass('ml-auto');
      }
    });

    it('puts the placeholder bar on the side each column aligns to', () => {
      const aligned: DataTableColumn<Row>[] = [
        { key: 'none', header: 'None', cell: (r) => r.name },
        { key: 'start', header: 'Start', cell: (r) => r.name, align: 'start' },
        { key: 'end', header: 'End', cell: (r) => r.name, align: 'end' },
        { key: 'left', header: 'Left', cell: (r) => r.name, align: 'left' },
        { key: 'right', header: 'Right', cell: (r) => r.name, align: 'right' },
        { key: 'center', header: 'Center', cell: (r) => r.name, align: 'center' },
      ];
      render(<DataTable data={twoRows} columns={aligned} rowKey={(r) => r.id} loading />);
      /** The margin classes that push a bar to a side. */
      const margins = ['ms-auto', 'me-auto', 'ml-auto', 'mr-auto', 'mx-auto'];
      for (const row of bodyRows()) {
        const pushed = within(row)
          .getAllByRole('cell')
          .map((cell) => {
            const bar = cell.querySelector('[aria-hidden="true"]')!;
            return margins.filter((margin) => bar.classList.contains(margin));
          });
        // A bar with no margin sits at the start. `left` and `right` keep their side.
        expect(pushed).toEqual([[], [], ['ms-auto'], ['mr-auto'], ['ml-auto'], ['mx-auto']]);
      }
    });

    it('disables the select-all checkbox, unchecked and not indeterminate, while rows are selected', async () => {
      const user = userEvent.setup();
      const onSelectionChange = vi.fn();
      const table = (loading: boolean) => (
        <DataTable
          data={twoRows}
          columns={columns}
          rowKey={(r) => r.id}
          selectable
          selected={new Set(['1'])}
          onSelectionChange={onSelectionChange}
          loading={loading}
        />
      );
      const { rerender } = render(table(true));
      const selectAll = screen.getByRole('checkbox', {
        name: 'Select all rows',
      }) as HTMLInputElement;
      expect(selectAll).toBeDisabled();
      expect(selectAll).toHaveClass('disabled:cursor-not-allowed');
      expect(selectAll).not.toBeChecked();
      expect(selectAll.indeterminate).toBe(false);
      await user.click(selectAll);
      expect(onSelectionChange).not.toHaveBeenCalled();

      rerender(table(false));
      expect(selectAll).toBeEnabled();
      expect(selectAll.indeterminate).toBe(true);
    });

    it("keeps a hideBelow column's class on its placeholder cells", () => {
      const responsive: DataTableColumn<Row>[] = [
        columns[0]!,
        { ...columns[1]!, hideBelow: 'md' },
        columns[2]!,
      ];
      render(<DataTable data={twoRows} columns={responsive} rowKey={(r) => r.id} loading />);
      // Five placeholder rows, not the two data rows, which have the same classes.
      const placeholders = bodyRows();
      expect(placeholders).toHaveLength(5);
      expect(screen.queryByText('Payments')).toBeNull();
      for (const row of placeholders) {
        const [nameCell, ownerCell, deploysCell] = within(row).getAllByRole('cell');
        expect(ownerCell).toHaveClass('px-3', 'py-[10px]', 'text-start', 'hidden', 'md:table-cell');
        expect(nameCell).not.toHaveClass('hidden');
        expect(deploysCell).toHaveClass('text-right');
      }
    });

    it('puts the loading label in the first column without hideBelow', () => {
      const firstHidden: DataTableColumn<Row>[] = [
        { ...columns[0]!, hideBelow: 'md' },
        ...columns.slice(1),
      ];
      render(<DataTable data={twoRows} columns={firstHidden} rowKey={(r) => r.id} loading />);
      const [nameCell, ownerCell] = within(bodyRows()[0]!).getAllByRole('cell');
      expect(within(ownerCell!).getByText('Reading your world.')).toBeInTheDocument();
      expect(within(nameCell!).queryByText('Reading your world.')).toBeNull();
    });

    it('puts the loading label in the first column when none has hideBelow', () => {
      render(<DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} loading />);
      const [nameCell] = within(bodyRows()[0]!).getAllByRole('cell');
      expect(within(nameCell!).getByText('Reading your world.')).toBeInTheDocument();
      expect(screen.getAllByText('Reading your world.')).toHaveLength(1);
    });

    it('reads loadingLabel in place of the default', () => {
      render(
        <DataTable
          data={twoRows}
          columns={columns}
          rowKey={(r) => r.id}
          loading
          loadingLabel="Fetching services"
        />,
      );
      expect(screen.getByText('Fetching services')).toBeInTheDocument();
      expect(screen.queryByText('Reading your world.')).toBeNull();
    });

    it('shows the empty state only once loading turns false', () => {
      const { rerender } = render(
        <DataTable
          data={[]}
          columns={columns}
          rowKey={(r: Row) => r.id}
          emptyState="No services"
          loading
        />,
      );
      expect(screen.queryByText('No services')).toBeNull();
      rerender(
        <DataTable
          data={[]}
          columns={columns}
          rowKey={(r: Row) => r.id}
          emptyState="No services"
          loading={false}
        />,
      );
      expect(screen.getByText('No services')).toBeInTheDocument();
    });

    it('renders its rows with no aria-busy without loading', () => {
      render(<DataTable data={twoRows} columns={columns} rowKey={(r) => r.id} />);
      expect(screen.getByRole('table')).not.toHaveAttribute('aria-busy');
      expect(bodyRows()).toHaveLength(2);
      expect(screen.getByText('payment-webhook-v2')).toBeInTheDocument();
      expect(screen.getByText('ledger-core')).toBeInTheDocument();
    });

    it('has no a11y violations while loading', async () => {
      const { container } = render(
        <DataTable
          data={twoRows}
          columns={columns}
          rowKey={(r) => r.id}
          selectable
          selected={new Set(['1'])}
          loading
        />,
      );
      expect(screen.getByRole('table')).toHaveAttribute('aria-busy', 'true');
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('size', () => {
    const bodyAndHeader = () => ({
      header: screen.getAllByRole('columnheader'),
      body: screen.getAllByRole('cell'),
    });

    it('has the medium text and padding by default', () => {
      render(<DataTable data={rows} columns={columns} rowKey={(r) => r.id} selectable />);
      expect(screen.getByRole('table')).toHaveClass('text-body-sm');
      const { header, body } = bodyAndHeader();
      for (const cell of header) expect(cell).toHaveClass('px-3', 'py-2');
      for (const cell of body) expect(cell).toHaveClass('px-3', 'py-[10px]');
    });

    it('has larger text and padding with "lg", in the selection cells too', () => {
      render(<DataTable data={rows} columns={columns} rowKey={(r) => r.id} selectable size="lg" />);
      expect(screen.getByRole('table')).toHaveClass('text-body');
      expect(screen.getByRole('table')).not.toHaveClass('text-body-sm');
      const { header, body } = bodyAndHeader();
      expect(header).toHaveLength(4);
      for (const cell of header) {
        expect(cell).toHaveClass('px-4');
        expect(cell).not.toHaveClass('px-3');
      }
      expect(body).toHaveLength(12);
      for (const cell of body) {
        expect(cell).toHaveClass('px-4', 'py-[14px]');
        expect(cell).not.toHaveClass('px-3');
        expect(cell).not.toHaveClass('py-[10px]');
      }
    });

    it('gives placeholder rows and the empty row the padding of "lg"', () => {
      const props = { columns, rowKey: (r: Row) => r.id, selectable: true, size: 'lg' } as const;
      const { rerender } = render(<DataTable data={[]} {...props} loading loadingRows={1} />);
      expect(bodyCells(0)).toHaveLength(4);
      for (const cell of bodyCells(0)) expect(cell).toHaveClass('px-4', 'py-[14px]');

      rerender(<DataTable data={[]} {...props} />);
      const empty = screen.getByRole('cell', { name: 'No data' });
      expect(empty).toHaveClass('px-4');
      expect(empty).not.toHaveClass('px-3');
    });
  });

  describe('touch sizes', () => {
    const props = { data: rows, columns, rowKey: (r: Row) => r.id };
    const TAP_HEIGHT = 'h-[var(--tap-min)]';

    it('gives every header cell the least height of a tap, and body cells only when selectable', () => {
      const { rerender } = render(<DataTable {...props} />);
      for (const cell of screen.getAllByRole('columnheader')) expect(cell).toHaveClass(TAP_HEIGHT);
      for (const cell of screen.getAllByRole('cell')) expect(cell).not.toHaveClass(TAP_HEIGHT);

      rerender(<DataTable {...props} selectable />);
      expect(screen.getAllByRole('columnheader')).toHaveLength(4);
      for (const cell of screen.getAllByRole('columnheader')) expect(cell).toHaveClass(TAP_HEIGHT);
      for (const cell of screen.getAllByRole('cell')) expect(cell).toHaveClass(TAP_HEIGHT);
    });

    it('gives placeholder rows the height of the rows they stand for', () => {
      render(<DataTable {...props} selectable loading loadingRows={1} />);
      expect(bodyCells(0)).toHaveLength(4);
      for (const cell of bodyCells(0)) expect(cell).toHaveClass(TAP_HEIGHT);
    });

    it('puts a tap area around each sort button', () => {
      render(<DataTable {...props} />);
      for (const button of screen.getAllByRole('button')) {
        // Behind the header's text, so what the header holds still gets the pointer.
        expect(button).toHaveClass('relative', 'isolate', 'after:-z-1', ...TAP_AREA.split(' '));
      }
    });

    it.each(['start', 'end', 'left', 'center', 'right'] as const)(
      'keeps the tap area of a %s-aligned last sort button inside a flush table',
      (align) => {
        const short: DataTableColumn<Row>[] = [
          { key: 'name', header: 'Name', accessor: (r) => r.name, align },
          { key: 'id', header: '#', accessor: (r) => r.id, align },
        ];
        const { rerender } = render(<DataTable {...props} columns={short} flush />);
        const [first, last] = screen.getAllByRole('button');
        // From the end edge, which is the left one in a right-to-left table.
        expect(last).toHaveClass('after:end-0', 'after:start-auto', 'after:translate-x-0');
        expect(last).not.toHaveClass('after:left-1/2');
        // No class of one direction only: the logical pair follows the table.
        expect(Array.from(last!.classList).filter((token) => /^(rtl|ltr):/.test(token))).toEqual(
          [],
        );
        expect(first).toHaveClass('after:left-1/2');

        rerender(<DataTable {...props} columns={short} />);
        expect(last).toHaveClass('after:left-1/2');
      },
    );

    it('puts a tap area around each checkbox, which keeps its name', async () => {
      const { container } = render(<DataTable {...props} selectable />);
      const names = ['Select all rows', 'Select row 1', 'Select row 2', 'Select row 3'];
      for (const name of names) {
        const checkbox = screen.getByRole('checkbox', { name });
        expect(checkbox).toHaveClass('size-[var(--table-check-size)]');
        expect(checkbox.closest('label')).toHaveClass('relative', ...TAP_AREA.split(' '));
      }
      expect(await axe(container)).toHaveNoViolations();
    });

    it('shows that select-all is disabled over its whole tap area while loading', () => {
      const { rerender } = render(<DataTable {...props} selectable loading />);
      const label = () =>
        screen.getByRole('checkbox', { name: 'Select all rows' }).closest('label');
      expect(label()).toHaveClass('cursor-not-allowed');
      expect(label()).not.toHaveClass('cursor-pointer');
      rerender(<DataTable {...props} selectable />);
      expect(label()).toHaveClass('cursor-pointer');
    });
  });

  describe('flush', () => {
    type HideBelow = DataTableColumn<Row>['hideBelow'];

    /** One text column per entry, hidden below that breakpoint. */
    const columnsHidden = (...hideBelow: HideBelow[]): DataTableColumn<Row>[] =>
      hideBelow.map((breakpoint, index) => ({
        key: `c${index}`,
        header: `Column ${index}`,
        cell: (r) => r.name,
        hideBelow: breakpoint,
      }));

    /** The start and end padding classes of each cell of a row, as one sorted string per cell. */
    const edgesOf = (row: HTMLElement) =>
      Array.from(row.children, (cell) =>
        Array.from(cell.classList)
          .filter((token) => /(^|:)p[se]-/.test(token))
          .sort()
          .join(' '),
      );

    /** Renders a flush table, and returns the edges of its header after checking the body's agree. */
    function renderFlush(
      hideBelow: HideBelow[],
      props: Partial<DataTableProps<Row>> = {},
    ): string[] {
      render(
        <DataTable
          data={rows.slice(0, 1)}
          columns={columnsHidden(...hideBelow)}
          rowKey={(r) => r.id}
          flush
          {...props}
        />,
      );
      const [header, body] = screen.getAllByRole('row');
      expect(edgesOf(body!)).toEqual(edgesOf(header!));
      return edgesOf(header!);
    }

    it('adds no edge class without it', () => {
      expect(renderFlush([undefined, 'md'], { flush: false })).toEqual(['', '']);
    });

    it('takes the outer padding off the first and last cell only', () => {
      expect(renderFlush([undefined, undefined, undefined])).toEqual(['ps-0', '', 'pe-0']);
    });

    it('takes both sides off a single column', () => {
      expect(renderFlush([undefined])).toEqual(['pe-0 ps-0']);
    });

    it('gives the second column its start padding back from where the first one shows', () => {
      expect(renderFlush(['md', undefined, undefined])).toEqual(['ps-0', 'md:ps-3 ps-0', 'pe-0']);
    });

    it('uses the smallest breakpoint of the columns before', () => {
      expect(renderFlush(['lg', 'sm', undefined, undefined])).toEqual([
        'ps-0',
        'lg:ps-3 ps-0',
        'ps-0 sm:ps-3',
        'pe-0',
      ]);
    });

    it('follows the same rule from the end', () => {
      expect(renderFlush([undefined, undefined, 'sm', 'xl'])).toEqual([
        'ps-0',
        'pe-0 sm:pe-3',
        'pe-0 xl:pe-3',
        'pe-0',
      ]);
    });

    it('gives back the padding of its size', () => {
      expect(renderFlush(['md', undefined, 'lg'], { size: 'lg' })).toEqual([
        'ps-0',
        'lg:pe-4 md:ps-4 pe-0 ps-0',
        'pe-0',
      ]);
    });

    it('takes the selection cell as the first, so no column is flush at the start', () => {
      expect(renderFlush(['md', undefined], { selectable: true })).toEqual(['ps-0', '', 'pe-0']);
    });

    it('makes the selection cell flush at the end while every column is hidden', () => {
      expect(renderFlush(['lg', 'md'], { selectable: true })).toEqual([
        'md:pe-3 pe-0 ps-0',
        'md:pe-3 pe-0',
        'pe-0',
      ]);
    });

    it('applies to placeholder rows and to the empty row', () => {
      const props = { data: [], rowKey: (r: Row) => r.id, flush: true };
      const flushColumns = columnsHidden('md', undefined);
      const { rerender } = render(
        <DataTable {...props} columns={flushColumns} loading loadingRows={1} />,
      );
      expect(edgesOf(bodyRow(0))).toEqual(['ps-0', 'md:ps-3 pe-0 ps-0']);

      rerender(<DataTable {...props} columns={flushColumns} />);
      expect(edgesOf(bodyRow(0))).toEqual(['pe-0 ps-0']);
    });
  });

  describe('sortSensitivity', () => {
    async function sortedNames(names: string[], props: Partial<DataTableProps<ValueRow>> = {}) {
      render(
        <DataTable
          data={names.map((value, index) => ({ id: `row-${index}`, value }))}
          columns={valueColumns}
          rowKey={(r) => r.id}
          {...props}
        />,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Value' }));
      return getValueTexts();
    }

    it('orders case and accents by default', async () => {
      expect(await sortedNames(['Émile', 'emile', 'Adam'])).toEqual(['Adam', 'emile', 'Émile']);
    });

    it('leaves words that differ only in case or accents in the order they came with "base"', async () => {
      expect(await sortedNames(['Émile', 'emile', 'Adam'], { sortSensitivity: 'base' })).toEqual([
        'Adam',
        'Émile',
        'emile',
      ]);
    });

    it('sorts again when it changes', () => {
      const table = (sortSensitivity: 'variant' | 'base') => (
        <DataTable
          data={valueData}
          columns={valueColumns}
          rowKey={(r) => r.id}
          defaultSort={{ key: 'value', direction: 'asc' }}
          sortSensitivity={sortSensitivity}
        />
      );
      // The same array each time, so that only the prop changes.
      const valueData = [
        { id: 'a', value: 'Émile' },
        { id: 'b', value: 'emile' },
      ];
      const { rerender } = render(table('variant'));
      expect(getValueTexts()).toEqual(['emile', 'Émile']);
      rerender(table('base'));
      expect(getValueTexts()).toEqual(['Émile', 'emile']);
    });

    it('still compares runs of digits as numbers with "base"', async () => {
      expect(await sortedNames(['unit 10', 'Unit 9'], { sortSensitivity: 'base' })).toEqual([
        'Unit 9',
        'unit 10',
      ]);
    });
  });

  describe('align', () => {
    /** A column with no `align`, then one for each value; the class each gives its cells. */
    const aligned: DataTableColumn<Row>[] = [
      { key: 'none', header: 'None', cell: (r) => r.name },
      { key: 'start', header: 'Start', cell: (r) => r.name, align: 'start' },
      { key: 'end', header: 'End', cell: (r) => r.name, align: 'end' },
      { key: 'left', header: 'Left', cell: (r) => r.name, align: 'left' },
      { key: 'right', header: 'Right', cell: (r) => r.name, align: 'right' },
      { key: 'center', header: 'Center', cell: (r) => r.name, align: 'center' },
    ];
    const expected = [
      'text-start',
      'text-start',
      'text-end',
      'text-left',
      'text-right',
      'text-center',
    ];

    /** The text-alignment classes of each of `cells`. */
    function alignmentsOf(cells: HTMLElement[]) {
      return cells.map((cell) =>
        Array.from(cell.classList).filter((token) =>
          /^text-(start|end|left|right|center)$/.test(token),
        ),
      );
    }

    it('starts a column with no align at the start, and follows the direction for start and end', () => {
      render(<DataTable data={rows} columns={aligned} rowKey={(r) => r.id} />);
      const [none, start, end] = bodyCells(0);
      expect(none).toHaveClass('text-start');
      expect(none).not.toHaveClass('text-left');
      expect(start).toHaveClass('text-start');
      expect(end).toHaveClass('text-end');
      expect(end).not.toHaveClass('text-right');
    });

    it('keeps left, right and center on their side', () => {
      render(<DataTable data={rows} columns={aligned} rowKey={(r) => r.id} />);
      const [, , , left, right, center] = bodyCells(0);
      expect(left).toHaveClass('text-left');
      expect(left).not.toHaveClass('text-start');
      expect(right).toHaveClass('text-right');
      expect(right).not.toHaveClass('text-end');
      expect(center).toHaveClass('text-center');
    });

    it('aligns the header cell, every body cell and every placeholder cell of a column alike', () => {
      const { rerender } = render(<DataTable data={rows} columns={aligned} rowKey={(r) => r.id} />);
      const one = expected.map((token) => [token]);
      expect(alignmentsOf(screen.getAllByRole('columnheader'))).toEqual(one);
      for (const index of rows.keys()) expect(alignmentsOf(bodyCells(index))).toEqual(one);

      rerender(<DataTable data={rows} columns={aligned} rowKey={(r) => r.id} loading />);
      expect(screen.getAllByRole('row')).toHaveLength(6);
      for (const index of [0, 4]) expect(alignmentsOf(bodyCells(index))).toEqual(one);
    });

    it('starts the header cell of the selection column at the start', () => {
      render(<DataTable data={rows} columns={columns} rowKey={(r) => r.id} selectable />);
      const header = screen.getByRole('checkbox', { name: 'Select all rows' }).closest('th');
      expect(header).toHaveClass('text-start');
      expect(header).not.toHaveClass('text-left');
    });
  });

  describe('sort mark', () => {
    /** The slot in a sort button that holds its mark: its only hidden child. */
    function markOf(name: string) {
      const slots = Array.from(screen.getByRole('button', { name }).children).filter(
        (child) => child.getAttribute('aria-hidden') === 'true',
      );
      expect(slots).toHaveLength(1);
      return slots[0]!;
    }
    const widthOf = (slot: Element) =>
      Array.from(slot.classList).filter((token) => token.startsWith('w-'));

    it('shows an icon in every sortable header that is not sorted, and an arrow in a sorted one', async () => {
      render(<DataTable data={rows} columns={columns} rowKey={(r) => r.id} />);
      for (const name of ['Name', 'Owner', 'Deploys/d']) {
        expect(markOf(name).querySelector('svg')).not.toBeNull();
      }
      const unsortedWidth = widthOf(markOf('Name'));
      expect(unsortedWidth).toHaveLength(1);

      await userEvent.click(screen.getByRole('button', { name: 'Name' }));
      expect(markOf('Name')).toHaveTextContent('↑');
      expect(markOf('Name').querySelector('svg')).toBeNull();
      expect(widthOf(markOf('Name'))).toEqual(unsortedWidth);
      expect(markOf('Owner').querySelector('svg')).not.toBeNull();

      await userEvent.click(screen.getByRole('button', { name: 'Name' }));
      expect(markOf('Name')).toHaveTextContent('↓');
      expect(widthOf(markOf('Name'))).toEqual(unsortedWidth);
    });

    it('goes before the text in a right-aligned column, and after it in the others', () => {
      render(
        <DataTable
          data={rows}
          columns={[...columns, { key: 'c', header: 'Mid', accessor: () => 1, align: 'center' }]}
          rowKey={(r) => r.id}
        />,
      );
      const sides = ['Name', 'Deploys/d', 'Mid'].map((name) =>
        markOf(name).previousSibling ? 'after' : 'before',
      );
      expect(sides).toEqual(['after', 'before', 'after']);
    });

    /** One sortable column for each value of `align`, named by it. */
    const alignedColumns: DataTableColumn<Row>[] = [
      { key: 'start', header: 'Start', accessor: (r) => r.name, align: 'start' },
      { key: 'end', header: 'End', accessor: (r) => r.name, align: 'end' },
      { key: 'left', header: 'Left', accessor: (r) => r.name, align: 'left' },
      { key: 'right', header: 'Right', accessor: (r) => r.name, align: 'right' },
      { key: 'center', header: 'Center', accessor: (r) => r.name, align: 'center' },
    ];

    /** Where the mark of each of `alignedColumns` is, relative to its header's text. */
    function markSides() {
      return Object.fromEntries(
        ['Start', 'End', 'Left', 'Right', 'Center'].map((name) => [
          name,
          markOf(name).previousSibling ? 'after' : 'before',
        ]),
      );
    }

    it('goes before the text of a column that ends at the end of the line: end, and right in a left-to-right table', () => {
      render(<DataTable data={rows} columns={alignedColumns} rowKey={(r) => r.id} />);
      expect(markSides()).toEqual({
        Start: 'after',
        End: 'before',
        Left: 'after',
        Right: 'before',
        Center: 'after',
      });
    });

    it('goes before the text of an end-aligned and of a left-aligned column in a right-to-left table', () => {
      render(
        <div dir="rtl">
          <DirectionProvider dir="rtl">
            <DataTable data={rows} columns={alignedColumns} rowKey={(r) => r.id} />
          </DirectionProvider>
        </div>,
      );
      // There the line ends at the left, so a right-aligned header ends where the line starts.
      expect(markSides()).toEqual({
        Start: 'after',
        End: 'before',
        Left: 'before',
        Right: 'after',
        Center: 'after',
      });
    });

    it('is absent from a column without an accessor', () => {
      render(
        <DataTable
          data={rows}
          columns={[{ key: 'plain', header: 'Plain', cell: (r) => r.name }]}
          rowKey={(r) => r.id}
        />,
      );
      const header = screen.getByRole('columnheader', { name: 'Plain' });
      expect(header).toHaveTextContent(/^Plain$/);
      expect(header.childElementCount).toBe(0);
    });
  });
});

describe('DataTableSortSelect', () => {
  const sortColumns: DataTableColumn<Row>[] = [
    { key: 'name', header: 'Name', accessor: (r) => r.name },
    { key: 'owner', header: 'Owner', accessor: (r) => r.owner },
    { key: 'status', header: 'Status', cell: (r) => r.owner },
    { key: 'deploys', header: 'Deploys/d', accessor: (r) => r.deploys },
  ];

  async function openSortSelect() {
    await userEvent.click(screen.getByRole('combobox', { name: 'Sort by' }));
    return screen.findByRole('listbox');
  }

  async function chooseSort(label: string) {
    await openSortSelect();
    await userEvent.click(screen.getByRole('option', { name: label }));
  }

  it('lists the default order and then only the sortable columns', async () => {
    render(<DataTableSortSelect columns={sortColumns} sort={null} onSortChange={vi.fn()} />);
    await openSortSelect();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Default order',
      'Name',
      'Owner',
      'Deploys/d',
    ]);
  });

  it("labels a column whose header is not a string with the column's key", async () => {
    const withNodeHeader: DataTableColumn<Row>[] = [
      { key: 'name', header: <strong>Name</strong>, accessor: (r) => r.name },
    ];
    render(<DataTableSortSelect columns={withNodeHeader} sort={null} onSortChange={vi.fn()} />);
    await openSortSelect();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Default order',
      'name',
    ]);
  });

  it('labels a column by its label before its header and its key', async () => {
    const labelled: DataTableColumn<Row>[] = [
      { key: 'name', header: <strong>Name</strong>, label: 'Service', accessor: (r) => r.name },
      { key: 'owner', header: 'Owner', label: 'Owning team', accessor: (r) => r.owner },
    ];
    render(<DataTableSortSelect columns={labelled} sort={null} onSortChange={vi.fn()} />);
    await openSortSelect();
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
      'Default order',
      'Service',
      'Owning team',
    ]);
  });

  describe('sortLabels', () => {
    // A key may hold any character, so nothing may be read back out of it.
    const labelledColumns: DataTableColumn<Row>[] = [
      { key: 'name', header: 'Name', accessor: (r) => r.name },
      {
        key: 'deploys:desc',
        header: 'Deploys/d',
        accessor: (r) => r.deploys,
        sortLabels: { asc: 'Fewest first', desc: 'Most first' },
      },
    ];

    it('gives the column two options, one per direction, and other columns one', async () => {
      render(<DataTableSortSelect columns={labelledColumns} sort={null} onSortChange={vi.fn()} />);
      await openSortSelect();
      expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual([
        'Default order',
        'Name',
        'Fewest first',
        'Most first',
      ]);
    });

    it.each([
      ['Fewest first', 'asc', 'desc'],
      ['Most first', 'desc', 'asc'],
    ] as const)(
      '"%s" sets the column and %s, whatever the direction was',
      async (option, direction, before) => {
        const onSortChange = vi.fn();
        render(
          <DataTableSortSelect
            columns={labelledColumns}
            sort={{ key: 'name', direction: before }}
            onSortChange={onSortChange}
          />,
        );
        await chooseSort(option);
        expect(onSortChange.mock.calls).toEqual([[{ key: 'deploys:desc', direction }]]);
      },
    );

    it('shows the option of the current direction, and keeps the direction button', async () => {
      const onSortChange = vi.fn();
      render(
        <DataTableSortSelect
          columns={labelledColumns}
          sort={{ key: 'deploys:desc', direction: 'desc' }}
          onSortChange={onSortChange}
        />,
      );
      expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Most first');
      await userEvent.click(screen.getByRole('button', { name: 'Sort ascending' }));
      expect(onSortChange.mock.calls).toEqual([[{ key: 'deploys:desc', direction: 'asc' }]]);
    });
  });

  it('shows the sorted column, and the default order when nothing is sorted', () => {
    const { rerender } = render(
      <DataTableSortSelect columns={sortColumns} sort={null} onSortChange={vi.fn()} />,
    );
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Default order');
    rerender(
      <DataTableSortSelect
        columns={sortColumns}
        sort={{ key: 'owner', direction: 'desc' }}
        onSortChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Owner');
  });

  it('shows a sort on a column that cannot sort as the default order, as the table treats it', () => {
    render(
      <DataTableSortSelect
        columns={sortColumns}
        sort={{ key: 'status', direction: 'asc' }}
        onSortChange={vi.fn()}
      />,
    );
    expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveTextContent('Default order');
    expect(screen.getByRole('button', { name: /^Sort (ascending|descending)$/ })).toBeDisabled();
  });

  it('sorts ascending by a column chosen when nothing was sorted', async () => {
    const onSortChange = vi.fn();
    render(<DataTableSortSelect columns={sortColumns} sort={null} onSortChange={onSortChange} />);
    await chooseSort('Owner');
    expect(onSortChange.mock.calls).toEqual([[{ key: 'owner', direction: 'asc' }]]);
  });

  it('keeps the current direction when another column is chosen', async () => {
    const onSortChange = vi.fn();
    render(
      <DataTableSortSelect
        columns={sortColumns}
        sort={{ key: 'name', direction: 'desc' }}
        onSortChange={onSortChange}
      />,
    );
    await chooseSort('Deploys/d');
    expect(onSortChange.mock.calls).toEqual([[{ key: 'deploys', direction: 'desc' }]]);
  });

  it('calls onSortChange with null when the default order is chosen', async () => {
    const onSortChange = vi.fn();
    render(
      <DataTableSortSelect
        columns={sortColumns}
        sort={{ key: 'owner', direction: 'asc' }}
        onSortChange={onSortChange}
      />,
    );
    await chooseSort('Default order');
    expect(onSortChange.mock.calls).toEqual([[null]]);
  });

  it('flips an ascending sort to descending', async () => {
    const onSortChange = vi.fn();
    render(
      <DataTableSortSelect
        columns={sortColumns}
        sort={{ key: 'name', direction: 'asc' }}
        onSortChange={onSortChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Sort descending' }));
    expect(onSortChange.mock.calls).toEqual([[{ key: 'name', direction: 'desc' }]]);
  });

  it('flips a descending sort to ascending', async () => {
    const onSortChange = vi.fn();
    render(
      <DataTableSortSelect
        columns={sortColumns}
        sort={{ key: 'name', direction: 'desc' }}
        onSortChange={onSortChange}
      />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Sort ascending' }));
    expect(onSortChange.mock.calls).toEqual([[{ key: 'name', direction: 'asc' }]]);
  });

  it('disables the direction button when nothing is sorted', async () => {
    const onSortChange = vi.fn();
    render(<DataTableSortSelect columns={sortColumns} sort={null} onSortChange={onSortChange} />);
    const directionButton = screen.getByRole('button', { name: /^Sort (ascending|descending)$/ });
    expect(directionButton).toBeDisabled();
    await userEvent.click(directionButton);
    expect(onSortChange).not.toHaveBeenCalled();
  });

  it('takes its own label and default-order label', async () => {
    render(
      <DataTableSortSelect
        columns={sortColumns}
        sort={null}
        onSortChange={vi.fn()}
        label="Order services by"
        unsortedLabel="As listed"
      />,
    );
    const trigger = screen.getByRole('combobox', { name: 'Order services by' });
    expect(trigger).toHaveTextContent('As listed');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <DataTableSortSelect
        columns={sortColumns}
        sort={{ key: 'name', direction: 'asc' }}
        onSortChange={vi.fn()}
      />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations while its select is open', async () => {
    render(
      <DataTableSortSelect
        columns={sortColumns}
        sort={{ key: 'name', direction: 'asc' }}
        onSortChange={vi.fn()}
      />,
    );
    expect(await openSortSelect()).toBeInTheDocument();
    // The options are portalled out of `container`, so scan the body. The
    // `region` rule judges whether a page puts its content in landmarks; that
    // is the page's job, not a component's.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});

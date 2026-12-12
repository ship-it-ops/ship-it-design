import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DataTable, type DataTableColumn } from './DataTable';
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

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, useState } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { SearchInput } from '../../components/Input/SearchInput';
import { Select } from '../../components/Select';

import { FilterBar } from './FilterBar';

/** The row that holds the controls: the first child of the landmark. */
function row() {
  const el = screen.getByRole('search').firstElementChild;
  if (!el) throw new Error('no row rendered');
  return el;
}

/** A page that holds its filter count, and clears it when Reset is pressed. */
function Harness() {
  const [count, setCount] = useState(2);
  return (
    <FilterBar activeCount={count} onReset={() => setCount(0)}>
      <input aria-label="Name" />
    </FilterBar>
  );
}

afterEach(() => vi.restoreAllMocks());

describe('FilterBar', () => {
  it('is a search landmark named "Filters" by default', () => {
    render(<FilterBar />);
    expect(screen.getByRole('search', { name: 'Filters' })).toBeInTheDocument();
  });

  it('takes its name from label', () => {
    render(<FilterBar label="Service filters" />);
    expect(screen.getByRole('search', { name: 'Service filters' })).toBeInTheDocument();
    expect(screen.queryByRole('search', { name: 'Filters' })).toBeNull();
  });

  it('lets a caller change the role', () => {
    render(<FilterBar role="group" />);
    expect(screen.queryByRole('search')).toBeNull();
    expect(screen.getByRole('group', { name: 'Filters' })).toBeInTheDocument();
  });

  it('renders its children and its actions inside the landmark', () => {
    render(
      <FilterBar actions={<button type="button">Columns</button>}>
        <input aria-label="Name" />
      </FilterBar>,
    );
    const bar = screen.getByRole('search');
    expect(bar).toContainElement(screen.getByRole('textbox', { name: 'Name' }));
    expect(bar).toContainElement(screen.getByRole('button', { name: 'Columns' }));
  });

  it('puts the children, then Reset, then the actions in the row', () => {
    render(
      <FilterBar onReset={() => {}} actions={<button type="button">Columns</button>}>
        <input aria-label="Name" />
      </FilterBar>,
    );
    const name = screen.getByRole('textbox', { name: 'Name' });
    const reset = screen.getByRole('button', { name: 'Reset' });
    const columns = screen.getByRole('button', { name: 'Columns' });
    expect(row()).toContainElement(columns);
    expect(name.compareDocumentPosition(reset) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(reset.compareDocumentPosition(columns) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  it('shows no Reset button without onReset', () => {
    render(<FilterBar />);
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
  });

  it('shows a Reset button with onReset, and a click calls it once', async () => {
    const onReset = vi.fn();
    render(<FilterBar onReset={onReset} />);
    await userEvent.click(screen.getByRole('button', { name: 'Reset' }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('keeps Reset focusable but inert at activeCount 0', async () => {
    const onReset = vi.fn();
    render(<FilterBar onReset={onReset} activeCount={0} />);
    const button = screen.getByRole('button', { name: 'Reset' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).not.toHaveAttribute('disabled');
    button.focus();
    expect(button).toHaveFocus();
    await userEvent.click(button);
    expect(onReset).not.toHaveBeenCalled();
  });

  it('lets Reset act at activeCount 2', async () => {
    const onReset = vi.fn();
    render(<FilterBar onReset={onReset} activeCount={2} />);
    const button = screen.getByRole('button', { name: 'Reset' });
    expect(button).not.toHaveAttribute('aria-disabled');
    await userEvent.click(button);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('lets Reset act when activeCount is not given', async () => {
    const onReset = vi.fn();
    render(<FilterBar onReset={onReset} />);
    const button = screen.getByRole('button', { name: 'Reset' });
    expect(button).not.toHaveAttribute('aria-disabled');
    await userEvent.click(button);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it('keeps focus on Reset when pressing it brings the count to 0', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const button = screen.getByRole('button', { name: 'Reset' });
    expect(button).not.toHaveAttribute('aria-disabled');
    button.focus();
    await user.keyboard('{Enter}');
    expect(screen.getByRole('button', { name: 'Reset' })).toBe(button);
    expect(button).toHaveFocus();
    expect(button).toHaveAttribute('aria-disabled', 'true');
  });

  it('dims only the label of Reset at activeCount 0, so its focus ring keeps its contrast', () => {
    render(<FilterBar onReset={() => {}} activeCount={0} />);
    const button = screen.getByRole('button', { name: 'Reset' });
    expect(button).toHaveAttribute('aria-disabled', 'true');
    expect(button).toHaveClass('aria-disabled:text-text-dim', 'aria-disabled:cursor-not-allowed');
    expect(button).not.toHaveClass('aria-disabled:opacity-40');
  });

  it('points resetRef at the Reset button', () => {
    const resetRef = createRef<HTMLButtonElement>();
    render(<FilterBar onReset={() => {}} resetRef={resetRef} />);
    expect(resetRef.current).toBe(screen.getByRole('button', { name: 'Reset' }));
  });

  it('names the Reset button with resetLabel', () => {
    render(<FilterBar onReset={() => {}} resetLabel="Clear filters" />);
    expect(screen.getByRole('button', { name: 'Clear filters' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Reset' })).toBeNull();
  });

  it('renders no status region without status', () => {
    render(<FilterBar />);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('shows status in one visible status region', () => {
    render(<FilterBar status="24 results" />);
    const regions = screen.getAllByRole('status');
    expect(regions).toHaveLength(1);
    expect(regions[0]).toHaveTextContent('24 results');
    expect(regions[0]!.style.position).not.toBe('absolute');
    expect(screen.getAllByText('24 results')).toHaveLength(1);
  });

  it('renders the status region inside the landmark for an empty status', () => {
    render(<FilterBar status="" />);
    expect(within(screen.getByRole('search')).getByRole('status')).toHaveTextContent('');
  });

  it('keeps the same status node when the text changes', () => {
    const { rerender } = render(<FilterBar status="24 results" />);
    const region = screen.getByRole('status');
    rerender(<FilterBar status="3 results" />);
    expect(screen.getByRole('status')).toBe(region);
    expect(region).toHaveTextContent('3 results');
    expect(region).not.toHaveTextContent('24 results');
  });

  it('lays the row out to wrap and caps each child at its width', () => {
    render(
      <FilterBar>
        <input aria-label="Name" />
      </FilterBar>,
    );
    expect(row()).toHaveClass('flex-wrap', '[&>*]:max-w-full', '[&>*]:min-w-0');
  });

  it('forwards the ref to the root and merges className', () => {
    const ref = createRef<HTMLDivElement>();
    render(<FilterBar ref={ref} className="custom-bar" />);
    const bar = screen.getByRole('search');
    expect(ref.current).toBe(bar);
    expect(bar).toHaveClass('custom-bar');
  });

  it('has no accessibility violations with a search, a select, Reset and a status', async () => {
    const { container } = render(
      <FilterBar onReset={() => {}} activeCount={1} status="24 results">
        <SearchInput placeholder="Search services" width={220} shortcut="" />
        <Select
          aria-label="Environment"
          options={[
            { value: '', label: 'All' },
            { value: 'prod', label: 'Production' },
          ]}
          value="prod"
        />
      </FilterBar>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

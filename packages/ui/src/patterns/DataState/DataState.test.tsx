import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DataState, type DataStateProps } from './DataState';

const LOADING = 'Reading your world.';
const EMPTY = 'Nothing to show';

/**
 * Finds text drawn on screen, leaving out the visually hidden status region,
 * which can hold the same words.
 */
const shown = { ignore: '[role="status"], script, style' };

/** A small component, so a loading state and a child can share one type. */
function Panel({ label }: { label: string }) {
  return <div data-testid="panel">{label}</div>;
}

afterEach(() => vi.restoreAllMocks());

describe('DataState', () => {
  describe('what it shows', () => {
    it('with loading shows the default loading state and not the children', () => {
      render(
        <DataState loading>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByText(LOADING, shown)).toBeInTheDocument();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    it('with none of loading, error and empty shows the children and no state', () => {
      render(
        <DataState>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByText('Rows')).toBeInTheDocument();
      expect(screen.queryByText(LOADING, shown)).toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.queryByRole('heading', { name: EMPTY })).toBeNull();
    });

    it('with an error and loading together shows the alert and no loading state', () => {
      render(
        <DataState error={new Error('x')} loading>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByText(LOADING, shown)).toBeNull();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    it('with an error and empty together shows the alert and no empty state', () => {
      render(<DataState error={new Error('x')} empty />);
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: EMPTY })).toBeNull();
    });

    it.each([
      { name: 'false', error: false },
      { name: 'null', error: null },
      { name: 'undefined', error: undefined },
    ])('does not count error={$name} as an error', ({ error }) => {
      render(
        <DataState error={error}>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.queryByRole('alert')).toBeNull();
      expect(screen.getByText('Rows')).toBeInTheDocument();
    });

    it('counts any other error value, such as a string, as an error', () => {
      render(
        <DataState error="timeout">
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByRole('alert')).toBeInTheDocument();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    it('with empty shows the default empty state with a "Nothing to show" heading', () => {
      render(
        <DataState empty>
          <p>Rows</p>
        </DataState>,
      );
      expect(screen.getByRole('heading', { name: EMPTY })).toBeInTheDocument();
      expect(screen.queryByText('Rows')).toBeNull();
    });

    it('with loading and empty together shows the loading state and no empty state', () => {
      render(<DataState loading empty />);
      expect(screen.getByText(LOADING, shown)).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: EMPTY })).toBeNull();
    });
  });

  describe('a function child', () => {
    it('is called exactly once when the content shows', () => {
      const child = vi.fn(() => <p>Rows</p>);
      render(<DataState>{child}</DataState>);
      expect(child).toHaveBeenCalledTimes(1);
      expect(screen.getByText('Rows')).toBeInTheDocument();
    });

    it.each<{ name: string; props: DataStateProps }>([
      { name: 'loading', props: { loading: true } },
      { name: 'error', props: { error: new Error('x') } },
      { name: 'empty', props: { empty: true } },
    ])('is not called in the $name state', ({ props }) => {
      const child = vi.fn(() => <p>Rows</p>);
      render(<DataState {...props}>{child}</DataState>);
      expect(child).not.toHaveBeenCalled();
      expect(screen.queryByText('Rows')).toBeNull();
    });
  });

  describe('what it announces', () => {
    it.each<{ name: string; props: DataStateProps; message: string }>([
      { name: 'loading', props: { loading: true }, message: LOADING },
      { name: 'empty', props: { empty: true }, message: EMPTY },
      { name: 'error', props: { error: new Error('x') }, message: '' },
      { name: 'content', props: {}, message: '' },
    ])('in the $name state has one status region, holding "$message"', ({ props, message }) => {
      render(
        <DataState {...props}>
          <p>Rows</p>
        </DataState>,
      );
      const regions = screen.getAllByRole('status');
      expect(regions).toHaveLength(1);
      expect(regions[0]!.textContent).toBe(message);
    });

    it('renders the status region empty on the server, with the loading state elsewhere', () => {
      const host = document.createElement('div');
      host.innerHTML = renderToString(<DataState loading />);
      const regions = host.querySelectorAll('[role="status"]');
      expect(regions).toHaveLength(1);
      expect(regions[0]!.textContent).toBe('');
      expect(host).toHaveTextContent(LOADING);
    });

    it('takes loadingLabel as the visible default and the announced text', () => {
      render(<DataState loading loadingLabel="Fetching deploys" />);
      expect(screen.getByText('Fetching deploys', shown)).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('Fetching deploys');
      expect(screen.queryByText(LOADING)).toBeNull();
    });

    it('takes emptyLabel as the visible default and the announced text', () => {
      render(<DataState empty emptyLabel="No deploys yet" />);
      expect(screen.getByRole('heading', { name: 'No deploys yet' })).toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveTextContent('No deploys yet');
      expect(screen.queryByText(EMPTY)).toBeNull();
    });

    it('keeps the same status element from loading to content', () => {
      const { rerender } = render(
        <DataState loading>
          <p>Rows</p>
        </DataState>,
      );
      const before = screen.getByRole('status');
      expect(before).toHaveTextContent(LOADING);
      rerender(
        <DataState>
          <p>Rows</p>
        </DataState>,
      );
      const after = screen.getByRole('status');
      expect(after).toBe(before);
      expect(after.textContent).toBe('');
    });
  });

  it('keeps one DOM node when the loading state and the child are the same component', () => {
    const { rerender } = render(
      <DataState loading loadingState={<Panel label="loading" />}>
        <Panel label="ready" />
      </DataState>,
    );
    const before = screen.getByTestId('panel');
    expect(before).toHaveTextContent('loading');
    rerender(
      <DataState loadingState={<Panel label="loading" />}>
        <Panel label="ready" />
      </DataState>,
    );
    const after = screen.getByTestId('panel');
    expect(after).toBe(before);
    expect(after).toHaveTextContent('ready');
  });

  describe('retrying', () => {
    it('passes onRetry to the default error state', async () => {
      const onRetry = vi.fn();
      render(<DataState error={new Error('x')} onRetry={onRetry} />);
      await userEvent.click(screen.getByRole('button', { name: 'Retry' }));
      expect(onRetry).toHaveBeenCalledTimes(1);
    });

    it('passes retrying to the default error state', () => {
      const { rerender } = render(<DataState error={new Error('x')} onRetry={() => {}} />);
      expect(screen.getByRole('button', { name: 'Retry' })).not.toHaveAttribute('aria-disabled');
      rerender(<DataState error={new Error('x')} onRetry={() => {}} retrying />);
      expect(screen.getByRole('button', { name: 'Retry' })).toHaveAttribute(
        'aria-disabled',
        'true',
      );
    });

    it('keeps focus on Retry while the same error is passed with loading and retrying', async () => {
      const error = new Error('x');
      const onRetry = vi.fn();
      const { rerender } = render(<DataState error={error} onRetry={onRetry} />);
      await userEvent.tab();
      const button = screen.getByRole('button', { name: 'Retry' });
      expect(button).toHaveFocus();
      rerender(<DataState error={error} loading retrying onRetry={onRetry} />);
      const after = screen.getByRole('button', { name: 'Retry' });
      expect(after).toBe(button);
      expect(after).toHaveFocus();
      expect(after).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('slots', () => {
    it('shows loadingState in place of the default loading state', () => {
      render(<DataState loading loadingState={<p>Custom loading</p>} />);
      expect(screen.getByText('Custom loading')).toBeInTheDocument();
      expect(screen.queryByText(LOADING, shown)).toBeNull();
    });

    it('shows emptyState in place of the default empty state', () => {
      render(<DataState empty emptyState={<p>Custom empty</p>} />);
      expect(screen.getByText('Custom empty')).toBeInTheDocument();
      expect(screen.queryByRole('heading', { name: EMPTY })).toBeNull();
    });

    it('shows errorState in place of the default error state', () => {
      render(<DataState error={new Error('x')} errorState={<p>Custom error</p>} />);
      expect(screen.getByText('Custom error')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });

    it('calls a function errorState with the error', () => {
      const error = new Error('The catalogue timed out');
      const errorState = vi.fn((e: unknown) => <p>{(e as Error).message}</p>);
      render(<DataState error={error} errorState={errorState} />);
      expect(errorState).toHaveBeenCalledWith(error);
      expect(screen.getByText('The catalogue timed out')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });

  it('adds no element between its parent and the content other than the status span', () => {
    render(
      <div data-testid="row">
        <span>first</span>
        <DataState>
          <span>middle</span>
        </DataState>
        <span>last</span>
      </div>,
    );
    const row = screen.getByTestId('row');
    const children = Array.from(row.children);
    expect(children).toHaveLength(4);
    expect(children[0]).toHaveTextContent('first');
    expect(children[1]!.tagName).toBe('SPAN');
    expect(children[1]).toHaveAttribute('role', 'status');
    expect(children[2]).toHaveTextContent('middle');
    expect(screen.getByText('middle').parentElement).toBe(row);
    expect(children[3]).toHaveTextContent('last');
  });

  it.each<{ name: string; props: DataStateProps }>([
    { name: 'loading', props: { loading: true } },
    { name: 'error', props: { error: new Error('x'), onRetry: () => {} } },
    { name: 'empty', props: { empty: true } },
    { name: 'content', props: {} },
  ])('has no a11y violations in the $name state', async ({ props }) => {
    const { container } = render(
      <DataState {...props}>
        <p>Rows</p>
      </DataState>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

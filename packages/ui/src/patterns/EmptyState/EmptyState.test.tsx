import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { EmptyState } from './EmptyState';

describe('EmptyState', () => {
  it('renders title and description', () => {
    render(<EmptyState title="No services yet" description="Connect a code source to start." />);
    expect(screen.getByText('No services yet')).toBeInTheDocument();
    expect(screen.getByText('Connect a code source to start.')).toBeInTheDocument();
  });

  it('renders chips and fires their handlers', async () => {
    const onClick = vi.fn();
    render(<EmptyState title="Ask anything" chips={[{ label: 'Who owns checkout?', onClick }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Who owns checkout?' }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <EmptyState title="No results" description="Try a broader search." icon="⌕" />,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('EmptyState live', () => {
  function renderLive(live?: 'off' | 'polite' | 'assertive') {
    return render(
      <EmptyState
        live={live}
        icon="!"
        title="Sync failed"
        description="The code source did not answer."
        chips={[{ label: 'Open settings' }]}
        action={<button type="button">Retry</button>}
      />,
    );
  }

  it.each([
    ['without live', undefined],
    ['with live="off"', 'off' as const],
  ])('adds no live region %s', (_label, live) => {
    const { container } = renderLive(live);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryByRole('status')).toBeNull();
    expect(screen.getByRole('heading', { name: 'Sync failed' }).parentElement).toBe(
      container.firstElementChild,
    );
  });

  it.each([
    ['assertive', 'alert'],
    ['polite', 'status'],
  ] as const)(
    'with live="%s", one %s holds the title and the description and not the controls',
    (live, role) => {
      renderLive(live);
      const regions = screen.getAllByRole(role);
      expect(regions).toHaveLength(1);
      const region = regions[0]!;
      expect(within(region).getByRole('heading', { name: 'Sync failed' })).toBeInTheDocument();
      expect(within(region).getByText('The code source did not answer.')).toBeInTheDocument();
      expect(region).not.toContainElement(screen.getByRole('button', { name: 'Retry' }));
      expect(region).not.toContainElement(screen.getByRole('button', { name: 'Open settings' }));
    },
  );

  it('with live="assertive" and no description, the alert holds the title', () => {
    render(<EmptyState live="assertive" title="Sync failed" />);
    expect(screen.getByRole('alert')).toContainElement(
      screen.getByRole('heading', { name: 'Sync failed' }),
    );
  });

  it('keeps the column layout inside the live region', () => {
    renderLive('assertive');
    expect(screen.getByRole('alert')).toHaveClass('flex', 'flex-col', 'items-center', 'gap-[10px]');
  });

  it('has no a11y violations with live="assertive"', async () => {
    const { container } = renderLive('assertive');
    expect(await axe(container)).toHaveNoViolations();
  });
});

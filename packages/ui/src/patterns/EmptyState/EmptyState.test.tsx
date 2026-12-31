import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef } from 'react';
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

describe('EmptyState announceKey', () => {
  function renderKeyed(announceKey: number) {
    return (
      <EmptyState
        live="assertive"
        announceKey={announceKey}
        icon="!"
        title="Sync failed"
        description="The code source did not answer."
        action={<button type="button">Retry</button>}
      />
    );
  }

  it('with live="assertive", a new announceKey mounts a new alert and keeps the action button', () => {
    const { rerender } = render(renderKeyed(1));
    const alertBefore = screen.getByRole('alert');
    const actionBefore = screen.getByRole('button', { name: 'Retry' });

    rerender(renderKeyed(2));

    const alertAfter = screen.getByRole('alert');
    expect(alertAfter).not.toBe(alertBefore);
    expect(alertBefore).not.toBeInTheDocument();
    expect(within(alertAfter).getByRole('heading', { name: 'Sync failed' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBe(actionBefore);
  });

  it('with the same announceKey keeps the alert', () => {
    const { rerender } = render(renderKeyed(1));
    const alertBefore = screen.getByRole('alert');

    rerender(renderKeyed(1));

    expect(screen.getByRole('alert')).toBe(alertBefore);
  });
});

describe('EmptyState titleRef', () => {
  it('gives the heading to the ref, and the heading takes focus from script', () => {
    const titleRef = createRef<HTMLHeadingElement>();
    render(<EmptyState title="No services yet" titleRef={titleRef} />);
    const heading = screen.getByRole('heading', { name: 'No services yet' });
    expect(titleRef.current).toBe(heading);
    act(() => titleRef.current!.focus());
    expect(heading).toHaveFocus();
    expect(heading).toHaveAttribute('tabindex', '-1');
    expect(heading).toHaveClass('outline-none', 'text-title-sm');
  });

  it('without titleRef the heading takes no focus', () => {
    render(<EmptyState title="No services yet" />);
    const heading = screen.getByRole('heading', { name: 'No services yet' });
    expect(heading).not.toHaveAttribute('tabindex');
    expect(heading).not.toHaveClass('outline-none');
  });
});

describe('EmptyState title of null', () => {
  it.each(['off', 'assertive'] as const)('draws no heading with live="%s"', (live) => {
    render(<EmptyState live={live} title={null} description="Connect a code source to start." />);
    expect(screen.queryByRole('heading')).toBeNull();
    expect(screen.getByText('Connect a code source to start.')).toBeInTheDocument();
  });
});

describe('EmptyState plain', () => {
  const box = ['rounded-base', 'border', 'border-dashed', 'border-border', 'bg-panel', 'p-6'];
  const column = ['flex', 'flex-col', 'items-center', 'gap-[10px]', 'text-center'];

  it('has no border, background, radius or padding, and keeps the centred column', () => {
    const { container } = render(<EmptyState plain title="No services yet" className="py-4" />);
    const root = container.firstElementChild!;
    for (const name of box) expect(root).not.toHaveClass(name);
    expect(root).toHaveClass(...column, 'py-4');
  });

  it('without plain draws the box around the column', () => {
    const { container } = render(<EmptyState title="No services yet" />);
    expect(container.firstElementChild).toHaveClass(...box, ...column);
  });
});

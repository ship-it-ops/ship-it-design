import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Chip } from './Chip';

describe('Chip', () => {
  it('renders', () => {
    render(<Chip>filter</Chip>);
    expect(screen.getByText('filter')).toBeInTheDocument();
  });

  it('renders the leading icon slot', () => {
    render(<Chip icon={<span data-testid="cicon">@</span>}>username</Chip>);
    expect(screen.getByTestId('cicon')).toBeInTheDocument();
  });

  it('pads its start and end sides, so the smaller padding stays beside the remove button', () => {
    render(<Chip>filter</Chip>);
    const chip = screen.getByText('filter');
    expect(chip).toHaveClass('pe-[var(--chip-pr)]', 'ps-[var(--chip-pl)]');
    expect(chip).not.toHaveClass('pr-[var(--chip-pr)]');
    expect(chip).not.toHaveClass('pl-[var(--chip-pl)]');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Chip onRemove={() => {}}>tag</Chip>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Chip remove button', () => {
  it('is named after text content and calls onRemove once', async () => {
    const handle = vi.fn();
    render(<Chip onRemove={handle}>Status</Chip>);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Status' }));
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it('is named after text with a value in it', () => {
    const value = 'Active';
    render(<Chip onRemove={() => {}}>Status: {value}</Chip>);
    expect(screen.getByRole('button')).toHaveAccessibleName('Remove Status: Active');
  });

  it('is named after a number', () => {
    render(<Chip onRemove={() => {}}>{3}</Chip>);
    expect(screen.getByRole('button')).toHaveAccessibleName('Remove 3');
  });

  it('is named "Remove" when the content is an element', () => {
    render(
      <Chip onRemove={() => {}}>
        <b>Bold</b>
      </Chip>,
    );
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
  });

  it('is named by removeLabel when the content is text', () => {
    render(
      <Chip onRemove={() => {}} removeLabel="Delete filter Status">
        Status
      </Chip>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('Delete filter Status');
  });

  it('is named by removeLabel when the content is an element', () => {
    render(
      <Chip onRemove={() => {}} removeLabel="Delete filter Status">
        <b>Status</b>
      </Chip>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('Delete filter Status');
  });

  it('is rendered only with onRemove', () => {
    const { rerender } = render(<Chip>Status</Chip>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<Chip onRemove={() => {}}>Status</Chip>);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('shows a focus ring, and an outline in its place in forced colours', () => {
    render(<Chip onRemove={() => {}}>Status</Chip>);
    // Forced colours drop box-shadows, and so the ring; `outline-hidden` hides
    // the outline elsewhere and draws it in a system colour there.
    expect(screen.getByRole('button')).toHaveClass(
      'rounded-full',
      'focus-visible:outline-hidden',
      'focus-visible:ring-focus-ring',
      'focus-visible:ring-[3px]',
    );
  });

  it('has no a11y violations in a row of chips', async () => {
    const value = 'Active';
    const { container } = render(
      <div>
        <Chip onRemove={() => {}}>Owner</Chip>
        <Chip onRemove={() => {}}>Status: {value}</Chip>
        <Chip onRemove={() => {}} removeLabel="Delete filter Priority">
          <b>Priority</b>
        </Chip>
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Chip color prop', () => {
  it('applies an inline tint when `color` is provided', () => {
    render(<Chip color="#7c3aed">Brand</Chip>);
    const el = screen.getByText('Brand');
    expect(el.style.background).toMatch(/color-mix\(in oklab/);
    expect(el.style.color).toBe('rgb(124, 58, 237)');
  });

  it('warns on invalid color', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Chip color="not-a-color">Bad</Chip>);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('[Chip]'));
    spy.mockRestore();
  });

  it('has no a11y violations (color path)', async () => {
    const { container } = render(<Chip color="#7c3aed">Brand</Chip>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

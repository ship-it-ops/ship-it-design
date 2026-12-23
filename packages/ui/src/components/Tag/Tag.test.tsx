import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Tag } from './Tag';

describe('Tag', () => {
  it('renders text', () => {
    render(<Tag>backend</Tag>);
    expect(screen.getByText('backend')).toBeInTheDocument();
  });

  it('renders the leading icon slot', () => {
    render(<Tag icon={<span data-testid="ticon">#</span>}>backend</Tag>);
    expect(screen.getByTestId('ticon')).toBeInTheDocument();
  });

  it('calls onRemove when × is clicked', async () => {
    const handle = vi.fn();
    render(<Tag onRemove={handle}>x</Tag>);
    await userEvent.click(screen.getByRole('button', { name: 'Remove x' }));
    expect(handle).toHaveBeenCalled();
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Tag onRemove={() => {}}>tag</Tag>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Tag remove button', () => {
  it('is named after text content and calls onRemove once', async () => {
    const handle = vi.fn();
    render(<Tag onRemove={handle}>Status</Tag>);
    await userEvent.click(screen.getByRole('button', { name: 'Remove Status' }));
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it('is named after text with a value in it', () => {
    const value = 'Active';
    render(<Tag onRemove={() => {}}>Status: {value}</Tag>);
    expect(screen.getByRole('button')).toHaveAccessibleName('Remove Status: Active');
  });

  it('is named after a number', () => {
    render(<Tag onRemove={() => {}}>{3}</Tag>);
    expect(screen.getByRole('button')).toHaveAccessibleName('Remove 3');
  });

  it('is named "Remove" when the content is an element', () => {
    render(
      <Tag onRemove={() => {}}>
        <b>Bold</b>
      </Tag>,
    );
    expect(screen.getByRole('button', { name: 'Remove' })).toBeInTheDocument();
  });

  it('is named by removeLabel when the content is text', () => {
    render(
      <Tag onRemove={() => {}} removeLabel="Delete filter Status">
        Status
      </Tag>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('Delete filter Status');
  });

  it('is named by removeLabel when the content is an element', () => {
    render(
      <Tag onRemove={() => {}} removeLabel="Delete filter Status">
        <b>Status</b>
      </Tag>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleName('Delete filter Status');
  });

  it('is rendered only with onRemove', () => {
    const { rerender } = render(<Tag>Status</Tag>);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
    rerender(<Tag onRemove={() => {}}>Status</Tag>);
    expect(screen.getByRole('button')).toBeInTheDocument();
  });

  it('shows a focus ring, and an outline in its place in forced colours', () => {
    render(<Tag onRemove={() => {}}>Status</Tag>);
    // Forced colours drop box-shadows, and so the ring; `outline-hidden` hides
    // the outline elsewhere and draws it in a system colour there.
    expect(screen.getByRole('button')).toHaveClass(
      'focus-visible:outline-hidden',
      'focus-visible:ring-focus-ring',
      'focus-visible:ring-[3px]',
    );
  });

  it('has no a11y violations in a row of tags', async () => {
    const value = 'Active';
    const { container } = render(
      <div>
        <Tag onRemove={() => {}}>Owner</Tag>
        <Tag onRemove={() => {}}>Status: {value}</Tag>
        <Tag onRemove={() => {}} removeLabel="Delete filter Priority">
          <b>Priority</b>
        </Tag>
      </div>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

describe('Tag color prop', () => {
  it('applies an inline tint when `color` is provided', () => {
    render(<Tag color="#7c3aed">Brand</Tag>);
    const el = screen.getByText('Brand');
    // jsdom normalizes color-mix; match the recipe loosely.
    expect(el.style.background).toMatch(/color-mix\(in oklab/);
    expect(el.style.color).toBe('rgb(124, 58, 237)');
  });

  it('warns on invalid color', () => {
    const spy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    render(<Tag color="not-a-color">Bad</Tag>);
    expect(spy).toHaveBeenCalledWith(expect.stringContaining('[Tag]'));
    spy.mockRestore();
  });

  it('has no a11y violations (color path)', async () => {
    const { container } = render(<Tag color="#7c3aed">Brand</Tag>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

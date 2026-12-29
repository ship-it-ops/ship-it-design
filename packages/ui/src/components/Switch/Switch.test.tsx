import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Switch } from './Switch';

describe('Switch', () => {
  it('toggles on click', async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    render(<Switch label="Auto-refresh" onCheckedChange={handle} />);
    await user.click(screen.getByLabelText('Auto-refresh'));
    expect(handle).toHaveBeenCalledWith(true);
  });

  it('does not toggle when disabled', async () => {
    const user = userEvent.setup();
    const handle = vi.fn();
    render(<Switch label="Auto-refresh" disabled onCheckedChange={handle} />);
    await user.click(screen.getByLabelText('Auto-refresh'));
    expect(handle).not.toHaveBeenCalled();
  });

  it('renders without a label', () => {
    render(<Switch aria-label="solo" />);
    expect(screen.getByRole('switch', { name: 'solo' })).toBeInTheDocument();
  });

  // Radix shifts the native input it renders in a form by its own width, which puts it
  // outside the control. jsdom has no layout: the Chrome check `rtl-controls-fit` measures this.
  it('does not shift the hidden input it renders in a form', () => {
    const { container } = render(
      <form>
        <Switch label="Auto-refresh" />
      </form>,
    );
    expect(container.querySelector('input')!.parentElement).toHaveClass(
      '[&>input]:transform-none!',
    );
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Switch label="Auto-refresh" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

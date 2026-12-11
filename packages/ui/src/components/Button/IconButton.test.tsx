import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { IconButton, iconButtonStyles } from './IconButton';

describe('IconButton', () => {
  it('exposes its label to assistive tech', () => {
    render(<IconButton aria-label="Open settings" icon="⚙" />);
    expect(screen.getByRole('button', { name: 'Open settings' })).toBeInTheDocument();
  });

  it('returns the same classes from `iconButtonStyles` at every density', () => {
    const withoutDensity = iconButtonStyles({ size: 'md' });
    expect(iconButtonStyles({ size: 'md', density: 'touch' })).toBe(withoutDensity);
    expect(iconButtonStyles({ size: 'md', density: 'comfortable' })).toBe(withoutDensity);
  });

  it('renders `data-density` from its `density` prop', () => {
    render(<IconButton aria-label="Add" icon="+" density="touch" />);
    expect(screen.getByRole('button', { name: 'Add' })).toHaveAttribute('data-density', 'touch');
  });

  it('renders no `data-density` without a `density` prop', () => {
    render(<IconButton aria-label="Add" icon="+" />);
    expect(screen.getByRole('button', { name: 'Add' })).not.toHaveAttribute('data-density');
  });

  it('keeps a `data-density` passed as a plain attribute', () => {
    render(<IconButton aria-label="Add" icon="+" data-density="auto" />);
    expect(screen.getByRole('button', { name: 'Add' })).toHaveAttribute('data-density', 'auto');
  });

  it('fires onClick', async () => {
    const handle = vi.fn();
    render(<IconButton aria-label="Add" icon="+" onClick={handle} />);
    await userEvent.click(screen.getByRole('button'));
    expect(handle).toHaveBeenCalledOnce();
  });

  it('has no accessibility violations', async () => {
    const { container } = render(<IconButton aria-label="Search" icon="⌕" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { SplitButton } from './SplitButton';

describe('SplitButton', () => {
  it('renders the main label and the menu chevron', () => {
    render(<SplitButton>Deploy</SplitButton>);
    expect(screen.getByRole('button', { name: 'Deploy' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'More actions' })).toBeInTheDocument();
  });

  it('routes click events to the correct segment', async () => {
    const onClick = vi.fn();
    const onMenu = vi.fn();
    render(
      <SplitButton onClick={onClick} onMenu={onMenu}>
        Deploy
      </SplitButton>,
    );

    await userEvent.click(screen.getByRole('button', { name: 'Deploy' }));
    expect(onClick).toHaveBeenCalledOnce();
    expect(onMenu).not.toHaveBeenCalled();

    await userEvent.click(screen.getByRole('button', { name: 'More actions' }));
    expect(onMenu).toHaveBeenCalledOnce();
  });

  it('disables both segments when disabled', () => {
    render(<SplitButton disabled>Deploy</SplitButton>);
    const buttons = screen.getAllByRole('button');
    buttons.forEach((b) => expect(b).toBeDisabled());
  });

  it('squares the two segments where they meet, by the start and end sides', () => {
    render(<SplitButton>Deploy</SplitButton>);
    const main = screen.getByRole('button', { name: 'Deploy' });
    const menu = screen.getByRole('button', { name: 'More actions' });
    expect(main).toHaveClass('rounded-e-none');
    expect(main).not.toHaveClass('rounded-r-none');
    expect(menu).toHaveClass('rounded-s-none');
    expect(menu).not.toHaveClass('rounded-l-none');
  });

  it.each([
    ['primary', 'border-e-on-primary/20', 'border-r-on-primary/20'],
    ['destructive', 'border-e-err-fg/20', 'border-r-err-fg/20'],
    ['success', 'border-e-ok-fg/20', 'border-r-ok-fg/20'],
    ['secondary', 'border-e-border-strong', 'border-r-border-strong'],
    ['outline', 'border-e-border-strong', 'border-r-border-strong'],
    ['ghost', 'border-e-border-strong', 'border-r-border-strong'],
  ] as const)(
    'draws the %s divider on the end side of the main segment',
    (variant, divider, physical) => {
      render(<SplitButton variant={variant}>Deploy</SplitButton>);
      const main = screen.getByRole('button', { name: 'Deploy' });
      expect(main).toHaveClass('border-e', divider);
      expect(main).not.toHaveClass('border-r');
      expect(main).not.toHaveClass(physical);
    },
  );

  it('has no a11y violations', async () => {
    const { container } = render(<SplitButton>Deploy</SplitButton>);
    expect(await axe(container)).toHaveNoViolations();
  });
});

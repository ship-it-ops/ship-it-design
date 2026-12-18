import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { FocusKeepingButton } from './FocusKeepingButton';

/** The ring of the decorative `Spinner`, if the button shows one. */
function spinnerRing(button: HTMLElement) {
  return button.querySelector('.rounded-full');
}

describe('FocusKeepingButton', () => {
  it('is a plain button that passes its click on when it is neither busy nor inactive', async () => {
    const onClick = vi.fn();
    render(
      <FocusKeepingButton icon={<svg data-testid="glyph" />} onClick={onClick}>
        Retry
      </FocusKeepingButton>,
    );
    const button = screen.getByRole('button', { name: 'Retry' });
    expect(button).not.toHaveAttribute('aria-disabled');
    expect(button).not.toHaveAttribute('aria-busy');
    expect(within(button).getByTestId('glyph')).toBeInTheDocument();
    expect(spinnerRing(button)).toBeNull();
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(onClick.mock.calls[0]![0]).toHaveProperty('type', 'click');
  });

  describe('while busy', () => {
    it('is aria-disabled and aria-busy, and not natively disabled', () => {
      render(<FocusKeepingButton busy>Retry</FocusKeepingButton>);
      const button = screen.getByRole('button', { name: 'Retry' });
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).toHaveAttribute('aria-busy', 'true');
      expect(button).not.toBeDisabled();
    });

    it('shows a decorative spinner in place of the icon', () => {
      render(
        <FocusKeepingButton busy icon={<svg data-testid="glyph" />}>
          Retry
        </FocusKeepingButton>,
      );
      const button = screen.getByRole('button', { name: 'Retry' });
      expect(screen.queryByTestId('glyph')).toBeNull();
      const ring = spinnerRing(button);
      expect(ring).not.toBeNull();
      expect(ring!.closest('[aria-hidden="true"]')).not.toBeNull();
      // The button already says it is busy, so the spinner is no region of its own.
      expect(screen.queryByRole('status')).toBeNull();
    });

    it('does not pass on a click, Enter or Space', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(
        <FocusKeepingButton busy onClick={onClick}>
          Retry
        </FocusKeepingButton>,
      );
      const button = screen.getByRole('button', { name: 'Retry' });
      await user.click(button);
      await user.keyboard('{Enter}');
      await user.keyboard(' ');
      expect(button).toHaveFocus();
      expect(onClick).not.toHaveBeenCalled();
    });

    it('keeps its element and its focus when it becomes busy and when that ends', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      const { rerender } = render(<FocusKeepingButton onClick={onClick}>Retry</FocusKeepingButton>);
      const button = screen.getByRole('button', { name: 'Retry' });
      button.focus();
      rerender(
        <FocusKeepingButton busy onClick={onClick}>
          Retry
        </FocusKeepingButton>,
      );
      expect(screen.getByRole('button', { name: 'Retry' })).toBe(button);
      expect(button).toHaveFocus();
      rerender(<FocusKeepingButton onClick={onClick}>Retry</FocusKeepingButton>);
      expect(button).toHaveFocus();
      await user.keyboard('{Enter}');
      expect(onClick).toHaveBeenCalledTimes(1);
    });

    it('still submits its form as a submit button, so the form must ignore that submit', async () => {
      const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
      render(
        <form onSubmit={onSubmit}>
          <FocusKeepingButton type="submit" busy>
            Save
          </FocusKeepingButton>
        </form>,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Save' }));
      expect(onSubmit).toHaveBeenCalledTimes(1);
    });

    it('has no a11y violations', async () => {
      const { container } = render(<FocusKeepingButton busy>Retry</FocusKeepingButton>);
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('while inactive', () => {
    it('is aria-disabled but not busy, keeps its icon, and can be focused', () => {
      render(
        <FocusKeepingButton inactive icon={<svg data-testid="glyph" />}>
          Reset
        </FocusKeepingButton>,
      );
      const button = screen.getByRole('button', { name: 'Reset' });
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toHaveAttribute('aria-busy');
      expect(button).not.toBeDisabled();
      expect(within(button).getByTestId('glyph')).toBeInTheDocument();
      expect(spinnerRing(button)).toBeNull();
      button.focus();
      expect(button).toHaveFocus();
    });

    it('does not pass on a click, Enter or Space', async () => {
      const user = userEvent.setup();
      const onClick = vi.fn();
      render(
        <FocusKeepingButton inactive onClick={onClick}>
          Reset
        </FocusKeepingButton>,
      );
      await user.click(screen.getByRole('button', { name: 'Reset' }));
      await user.keyboard('{Enter}');
      await user.keyboard(' ');
      expect(onClick).not.toHaveBeenCalled();
    });
  });

  describe('dim', () => {
    it('dims the whole button by default, as a disabled Button is', () => {
      render(<FocusKeepingButton busy>Retry</FocusKeepingButton>);
      expect(screen.getByRole('button', { name: 'Retry' })).toHaveClass(
        'aria-disabled:cursor-not-allowed',
        'aria-disabled:opacity-40',
      );
    });

    it("dims only the label with dim='label', so the focus ring keeps its contrast", () => {
      render(
        <FocusKeepingButton inactive dim="label">
          Reset
        </FocusKeepingButton>,
      );
      const button = screen.getByRole('button', { name: 'Reset' });
      expect(button).toHaveClass('aria-disabled:text-text-dim', 'aria-disabled:cursor-not-allowed');
      expect(button).not.toHaveClass('aria-disabled:opacity-40');
    });
  });

  it('forwards its ref, and passes Button props and a class through', () => {
    const ref = createRef<HTMLButtonElement>();
    render(
      <FocusKeepingButton ref={ref} variant="ghost" size="sm" disabled className="mt-2">
        Save
      </FocusKeepingButton>,
    );
    const button = screen.getByRole('button', { name: 'Save' });
    expect(ref.current).toBe(button);
    expect(button).toBeDisabled();
    expect(button).toHaveClass('mt-2', 'bg-transparent', 'aria-disabled:opacity-40');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { DirectionProvider } from '../DirectionProvider';

import { OTP } from './OTP';

/** The row the boxes stand in. It has no role, so it is reached from a box. */
const row = () => screen.getAllByRole('textbox')[0]!.parentElement!;

describe('OTP', () => {
  it('renders the requested number of slots', () => {
    render(<OTP length={4} />);
    expect(screen.getAllByRole('textbox')).toHaveLength(4);
  });

  it('auto-advances after typing a digit', async () => {
    render(<OTP length={4} />);
    const slots = screen.getAllByRole('textbox');
    await userEvent.click(slots[0]!);
    await userEvent.keyboard('1');
    expect(slots[1]).toHaveFocus();
  });

  it('rejects non-digit input', async () => {
    render(<OTP length={4} />);
    const slots = screen.getAllByRole('textbox');
    await userEvent.click(slots[0]!);
    await userEvent.keyboard('a');
    expect(slots[0]).toHaveValue('');
  });

  it('calls onComplete when all slots filled', async () => {
    const handle = vi.fn();
    render(<OTP length={3} onComplete={handle} />);
    const slots = screen.getAllByRole('textbox');
    await userEvent.click(slots[0]!);
    await userEvent.keyboard('123');
    expect(handle).toHaveBeenCalledWith('123');
  });

  it('announces "Code complete" via a polite live region when filled', async () => {
    const { container } = render(<OTP length={3} />);
    const liveRegion = container.querySelector('[aria-live="polite"]');
    expect(liveRegion).not.toBeNull();
    expect(liveRegion).toHaveTextContent('');
    const slots = screen.getAllByRole('textbox');
    await userEvent.click(slots[0]!);
    await userEvent.keyboard('123');
    expect(liveRegion).toHaveTextContent('Code complete');
  });

  it('clears the completion announcement when the code becomes incomplete', async () => {
    const { container } = render(<OTP length={3} />);
    const liveRegion = container.querySelector('[aria-live="polite"]')!;
    const slots = screen.getAllByRole('textbox');
    await userEvent.click(slots[0]!);
    await userEvent.keyboard('123');
    expect(liveRegion).toHaveTextContent('Code complete');
    // Clear the last slot — focus + select (via onFocus) means Backspace deletes the digit.
    await userEvent.click(slots[2]!);
    await userEvent.keyboard('{Backspace}');
    expect(liveRegion).toHaveTextContent('');
  });

  // A code is a string of digits, which reads left to right in right-to-left text too.
  it('lays the boxes out left to right, and leaves the row where it is, in a left-to-right page', () => {
    render(<OTP length={4} />);
    expect(row()).toHaveAttribute('dir', 'ltr');
    expect(row()).not.toHaveClass('justify-end');
  });

  it('lays the boxes out left to right in a right-to-left page, at the side reading begins on', () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <OTP length={4} />
        </DirectionProvider>
      </div>,
    );
    expect(row()).toHaveAttribute('dir', 'ltr');
    expect(row()).toHaveClass('justify-end');
  });

  it('lets className place the row in a right-to-left page', () => {
    render(
      <div dir="rtl">
        <DirectionProvider dir="rtl">
          <OTP length={4} className="justify-center" />
        </DirectionProvider>
      </div>,
    );
    expect(row()).toHaveClass('justify-center');
    expect(row()).not.toHaveClass('justify-end');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<OTP length={3} />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

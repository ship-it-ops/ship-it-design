import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { AskBar } from './AskBar';

describe('AskBar', () => {
  it('disables submit when empty', () => {
    render(<AskBar />);
    expect(screen.getByRole('button', { name: 'Ask' })).toBeDisabled();
  });

  it('submits the typed value via the button', async () => {
    const onSubmit = vi.fn();
    render(<AskBar onSubmit={onSubmit} />);
    await userEvent.type(screen.getByRole('textbox'), 'Who is on-call?');
    await userEvent.click(screen.getByRole('button', { name: 'Ask' }));
    expect(onSubmit).toHaveBeenCalledWith('Who is on-call?');
  });

  it('submits on ⌘↵', async () => {
    const onSubmit = vi.fn();
    render(<AskBar onSubmit={onSubmit} />);
    const input = screen.getByRole('textbox');
    await userEvent.type(input, 'Recent rollbacks');
    await userEvent.keyboard('{Meta>}{Enter}{/Meta}');
    expect(onSubmit).toHaveBeenCalledWith('Recent rollbacks');
  });

  it('does not submit on plain Enter', async () => {
    const onSubmit = vi.fn();
    render(<AskBar onSubmit={onSubmit} />);
    await userEvent.type(screen.getByRole('textbox'), 'hi{Enter}');
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('keeps the field line height at touch density', () => {
    render(<AskBar density="touch" />);
    const field = screen.getByRole('textbox');
    expect(field).toHaveClass('leading-[1.5]');
    expect(field).toHaveClass('text-m-body');
  });

  it('density="touch" sets data-density="touch" on the form', () => {
    render(<AskBar density="touch" />);
    expect(screen.getByRole('search')).toHaveAttribute('data-density', 'touch');
  });

  it('no density sets no data-density', () => {
    render(<AskBar />);
    expect(screen.getByRole('search')).not.toHaveAttribute('data-density');
  });

  it('density="touch" scopes the submit button through the form, not its own attribute', () => {
    render(<AskBar density="touch" />);
    const button = screen.getByRole('button', { name: 'Ask' });
    expect(button).not.toHaveAttribute('data-density');
    expect(button.closest('[data-density]')).toBe(screen.getByRole('search'));
  });

  it('hides the ⌘↵ hint for a coarse pointer', () => {
    render(<AskBar />);
    expect(screen.getByText('⌘↵')).toHaveClass('pointer-coarse:hidden');
  });

  it('keeps the comfortable layout inside a touch scope when no density is given', () => {
    render(
      <div data-density="touch">
        <AskBar />
      </div>,
    );
    expect(screen.getByText('⌘↵')).toBeInTheDocument();
    expect(screen.getByRole('search').style.maxWidth).toBe('620px');
  });

  // The ring is a shadow on the frame, which forced colours drop. There the
  // frame draws the outline instead, and the textarea inside it draws none.
  it('in forced colours, outlines the frame, where the ring is, and not the textarea', () => {
    render(<AskBar />);
    expect(screen.getByRole('search')).toHaveClass(
      'focus-within:ring-[3px]',
      'focus-within:outline-hidden',
    );
    expect(screen.getByRole('textbox')).toHaveClass('outline-none', 'forced-colors:!outline-none');
  });

  it('pushes the hint and the submit button to the end of the row, whichever side that is', () => {
    render(<AskBar />);
    const group = screen.getByRole('button', { name: 'Ask' }).parentElement;
    expect(group).toHaveClass('ms-auto');
    expect(group).not.toHaveClass('ml-auto');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<AskBar placeholder="Ask anything…" />);
    expect(await axe(container)).toHaveNoViolations();
  });
});

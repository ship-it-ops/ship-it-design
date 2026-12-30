import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRef, type FormEvent } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../Field';

import { PasswordInput } from './PasswordInput';

/** A password input has no role, so the tests reach it through a test id. */
const INPUT = 'password';

describe('PasswordInput', () => {
  it('hides the value: the input is a password input', () => {
    render(<PasswordInput aria-label="Password" data-testid={INPUT} />);
    expect(screen.getByTestId(INPUT)).toHaveAttribute('type', 'password');
  });

  it('starts with a toggle named "Show password" that is not pressed', () => {
    render(<PasswordInput aria-label="Password" />);
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('shows the value when the toggle is pressed, under the same name, keeping the value', async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" data-testid={INPUT} />);
    const input = screen.getByTestId(INPUT);
    await user.type(input, 'hunter2');

    await user.click(screen.getByRole('button', { name: 'Show password' }));

    expect(input).toHaveAttribute('type', 'text');
    expect(input).toHaveValue('hunter2');
    expect(screen.getByRole('button', { name: 'Show password' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('hides the value again when the toggle is pressed a second time', async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" data-testid={INPUT} />);
    const toggle = screen.getByRole('button', { name: 'Show password' });

    await user.click(toggle);
    await user.click(toggle);

    expect(screen.getByTestId(INPUT)).toHaveAttribute('type', 'password');
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
  });

  it('keeps the same input, and its focus, across the switch', async () => {
    const user = userEvent.setup();
    const ref = createRef<HTMLInputElement>();
    render(<PasswordInput aria-label="Password" ref={ref} />);
    const input = ref.current;
    if (!input) throw new Error('The ref does not point at the input.');
    await user.type(input, 'hunter2');
    expect(input).toHaveFocus();

    await user.click(screen.getByRole('button', { name: 'Show password' }));

    expect(ref.current).toBe(input);
    expect(input).toHaveFocus();
    expect(input).toHaveValue('hunter2');
  });

  it('does not move focus to the input when the toggle is pressed with nothing focused', async () => {
    const user = userEvent.setup();
    render(<PasswordInput aria-label="Password" data-testid={INPUT} />);
    const toggle = screen.getByRole('button', { name: 'Show password' });

    await user.click(toggle);

    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByTestId(INPUT)).not.toHaveFocus();
  });

  it('names the toggle with toggleLabel', () => {
    render(<PasswordInput aria-label="Passwort" toggleLabel="Passwort anzeigen" />);
    expect(screen.getByRole('button', { name: 'Passwort anzeigen' })).toBeInTheDocument();
  });

  it('does not submit the form around it when the toggle is pressed', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn((event: FormEvent) => event.preventDefault());
    render(
      <form onSubmit={onSubmit}>
        <PasswordInput aria-label="Password" />
      </form>,
    );
    const toggle = screen.getByRole('button', { name: 'Show password' });
    expect(toggle).toHaveAttribute('type', 'button');

    await user.click(toggle);

    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('disables both the input and the toggle when disabled', () => {
    render(<PasswordInput aria-label="Password" data-testid={INPUT} disabled />);
    expect(screen.getByTestId(INPUT)).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Show password' })).toBeDisabled();
  });

  it('puts inputClassName on the input only', () => {
    const { container } = render(
      <PasswordInput aria-label="Password" data-testid={INPUT} inputClassName="font-mono" />,
    );
    const input = screen.getByTestId(INPUT);
    expect(input).toHaveClass('font-mono');
    expect(input).not.toHaveClass('font-sans');
    expect(container.querySelectorAll('.font-mono')).toHaveLength(1);
  });

  it('forwards the ref to the <input>', () => {
    const ref = createRef<HTMLInputElement>();
    render(<PasswordInput aria-label="Password" data-testid={INPUT} ref={ref} />);
    expect(ref.current).toBeInstanceOf(HTMLInputElement);
    expect(ref.current).toBe(screen.getByTestId(INPUT));
  });

  it('has no a11y violations', async () => {
    const { container } = render(<PasswordInput aria-label="Password" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('in a Field', () => {
    it('is named by the label, described by the error and invalid', () => {
      render(
        <Field label="Password" error="Too short">
          <PasswordInput data-testid={INPUT} />
        </Field>,
      );
      const input = screen.getByTestId(INPUT);
      expect(input).toHaveAccessibleName(/Password/);
      expect(input).toHaveAccessibleDescription('Too short');
      expect(input).toHaveAttribute('aria-invalid', 'true');
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Field label="Password" error="Too short">
          <PasswordInput />
        </Field>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});

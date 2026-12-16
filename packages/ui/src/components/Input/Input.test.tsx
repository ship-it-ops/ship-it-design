import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../Field';

import { Input } from './Input';

/** The element that wraps the `<input>` and carries its border. */
function wrapperOf(input: HTMLElement): HTMLElement {
  const wrapper = input.parentElement;
  if (!wrapper) throw new Error('The input has no wrapper.');
  return wrapper;
}

/** The control a `Field` with `label="Email"` and `error="Required"` binds. */
function expectBoundWithError(input: HTMLElement) {
  expect(input).toHaveAccessibleName(/Email/);
  expect(input).toHaveAccessibleDescription('Required');
  expect(input).toHaveAttribute('aria-invalid', 'true');
  expect(wrapperOf(input)).toHaveClass('border-err');
}

describe('Input', () => {
  it('renders a placeholder', () => {
    render(<Input placeholder="org.example.com" />);
    expect(screen.getByPlaceholderText('org.example.com')).toBeInTheDocument();
  });

  it('fires onChange as the user types', async () => {
    const handle = vi.fn();
    render(<Input placeholder="x" onChange={(e) => handle(e.target.value)} />);
    await userEvent.type(screen.getByPlaceholderText('x'), 'abc');
    expect(handle).toHaveBeenLastCalledWith('abc');
  });

  it('marks aria-invalid when error', () => {
    render(<Input placeholder="x" error />);
    expect(screen.getByPlaceholderText('x')).toHaveAttribute('aria-invalid', 'true');
  });

  it('renders icon and trailing slots', () => {
    render(
      <Input
        placeholder="x"
        icon={<span data-testid="lead">@</span>}
        trailing={<span data-testid="trail">.com</span>}
      />,
    );
    expect(screen.getByTestId('lead')).toBeInTheDocument();
    expect(screen.getByTestId('trail')).toBeInTheDocument();
  });

  it('blocks typing when disabled', async () => {
    render(<Input placeholder="x" disabled />);
    const input = screen.getByPlaceholderText('x');
    await userEvent.type(input, 'abc');
    expect(input).toHaveValue('');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <>
        <label htmlFor="email">Email</label>
        <Input id="email" placeholder="me@org.com" />
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the forced-colours focus outline on its frame, not on the input inside it', () => {
    render(<Input aria-label="Email" />);
    const input = screen.getByRole('textbox', { name: 'Email' });
    expect(wrapperOf(input)).toHaveClass('focus-within:ring-[3px]', 'focus-within:outline-hidden');
    expect(input).toHaveClass('forced-colors:!outline-none');
  });

  describe('in a Field', () => {
    it('is named by the label, described by the error, invalid, and in its error tone', () => {
      render(
        <Field label="Email" error="Required">
          <Input placeholder="me@org.com" />
        </Field>,
      );
      expectBoundWithError(screen.getByRole('textbox', { name: /Email/ }));
    });

    it('is announced as required in a required field', () => {
      render(
        <Field label="Email" required>
          <Input />
        </Field>,
      );
      expect(screen.getByRole('textbox', { name: /Email/ })).toHaveAttribute(
        'aria-required',
        'true',
      );
    });

    it('is described by the hint and not invalid when the field has a hint and no error', () => {
      render(
        <Field label="Email" hint="We never share it">
          <Input />
        </Field>,
      );
      const input = screen.getByRole('textbox', { name: /Email/ });
      expect(input).toHaveAccessibleDescription('We never share it');
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(wrapperOf(input)).not.toHaveClass('border-err');
    });

    it('keeps aria-invalid from its own error prop in a field without an error', () => {
      render(
        <Field label="Email">
          <Input error />
        </Field>,
      );
      const input = screen.getByRole('textbox', { name: /Email/ });
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(wrapperOf(input)).toHaveClass('border-err');
    });

    it("keeps aria-invalid from its own error prop when a render prop's undefined aria-invalid is spread onto it", () => {
      render(<Field label="Email">{(p) => <Input error {...p} />}</Field>);
      expect(screen.getByRole('textbox', { name: /Email/ })).toHaveAttribute(
        'aria-invalid',
        'true',
      );
    });

    it('binds through a render prop that spreads the props onto it as it does as a plain child', () => {
      render(
        <Field label="Email" error="Required">
          {(p) => <Input placeholder="me@org.com" {...p} />}
        </Field>,
      );
      expectBoundWithError(screen.getByRole('textbox', { name: /Email/ }));
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Field label="Email" error="Required">
          <Input placeholder="me@org.com" />
        </Field>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('outside a Field', () => {
    it('shows the error tone when aria-invalid', () => {
      render(<Input aria-label="Email" aria-invalid />);
      expect(wrapperOf(screen.getByRole('textbox', { name: 'Email' }))).toHaveClass('border-err');
    });

    it('does not show the error tone without aria-invalid', () => {
      render(<Input aria-label="Email" />);
      expect(wrapperOf(screen.getByRole('textbox', { name: 'Email' }))).not.toHaveClass(
        'border-err',
      );
    });
  });
});

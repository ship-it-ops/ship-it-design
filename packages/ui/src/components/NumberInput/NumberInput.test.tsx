import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../Field';

import { NumberInput } from './NumberInput';

/** The element that wraps the `<input>` and its steppers, and carries the border. */
function wrapperOf(input: HTMLElement): HTMLElement {
  const wrapper = input.parentElement;
  if (!wrapper) throw new Error('The input has no wrapper.');
  return wrapper;
}

describe('NumberInput', () => {
  it('increments on +', async () => {
    const handle = vi.fn();
    render(<NumberInput defaultValue={2} onValueChange={handle} aria-label="Drivers" />);
    await userEvent.click(screen.getByRole('button', { name: 'Increment' }));
    expect(handle).toHaveBeenLastCalledWith(3);
  });

  it('decrements on −', async () => {
    const handle = vi.fn();
    render(<NumberInput defaultValue={2} onValueChange={handle} aria-label="Drivers" />);
    await userEvent.click(screen.getByRole('button', { name: 'Decrement' }));
    expect(handle).toHaveBeenLastCalledWith(1);
  });

  it('clamps at min and max', async () => {
    const handle = vi.fn();
    render(
      <NumberInput defaultValue={1} min={1} max={2} onValueChange={handle} aria-label="Range" />,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Decrement' }));
    expect(handle).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Increment' }));
    expect(handle).toHaveBeenLastCalledWith(2);
    await userEvent.click(screen.getByRole('button', { name: 'Increment' }));
    expect(handle).toHaveBeenCalledTimes(1);
  });

  it('responds to arrow keys', async () => {
    const handle = vi.fn();
    render(<NumberInput defaultValue={3} onValueChange={handle} aria-label="Days" />);
    const input = screen.getByRole('spinbutton');
    input.focus();
    await userEvent.keyboard('{ArrowUp}');
    expect(handle).toHaveBeenLastCalledWith(4);
    await userEvent.keyboard('{ArrowDown}{ArrowDown}');
    expect(handle).toHaveBeenLastCalledWith(2);
  });

  it('has no a11y violations', async () => {
    const { container } = render(<NumberInput defaultValue={1} aria-label="Additional drivers" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('shows the forced-colours focus outline on its frame, not on the input inside it', () => {
    render(<NumberInput aria-label="Guests" />);
    const input = screen.getByRole('spinbutton', { name: 'Guests' });
    expect(wrapperOf(input)).toHaveClass('focus-within:ring-[3px]', 'focus-within:outline-hidden');
    expect(input).toHaveClass('forced-colors:!outline-none');
  });

  it("draws its steppers' focus outline inside them, where the clipping frame leaves it whole", () => {
    render(<NumberInput defaultValue={2} aria-label="Guests" />);
    expect(screen.getByRole('button', { name: 'Decrement' })).toHaveClass(
      'focus-visible:-outline-offset-2',
    );
    expect(screen.getByRole('button', { name: 'Increment' })).toHaveClass(
      'focus-visible:-outline-offset-2',
    );
  });

  describe('in a Field', () => {
    it('is named by the label, described by the error, invalid, and in its error tone', () => {
      render(
        <Field label="Email" error="Required">
          <NumberInput />
        </Field>,
      );
      const input = screen.getByRole('spinbutton', { name: /Email/ });
      expect(input).toHaveAccessibleDescription('Required');
      expect(input).toHaveAttribute('aria-invalid', 'true');
      expect(wrapperOf(input)).toHaveClass('border-err');
    });

    it('is announced as required in a required field', () => {
      render(
        <Field label="Email" required>
          <NumberInput />
        </Field>,
      );
      expect(screen.getByRole('spinbutton', { name: /Email/ })).toHaveAttribute(
        'aria-required',
        'true',
      );
    });

    it('is described by the hint and not invalid when the field has a hint and no error', () => {
      render(
        <Field label="Email" hint="We never share it">
          <NumberInput />
        </Field>,
      );
      const input = screen.getByRole('spinbutton', { name: /Email/ });
      expect(input).toHaveAccessibleDescription('We never share it');
      expect(input).not.toHaveAttribute('aria-invalid');
      expect(wrapperOf(input)).not.toHaveClass('border-err');
    });

    it("points its stepper buttons' aria-controls at the input, which takes the field's id", () => {
      render(
        <Field label="Email">
          <NumberInput defaultValue={2} />
        </Field>,
      );
      const input = screen.getByRole('spinbutton', { name: /Email/ });
      expect(input.id).not.toBe('');
      expect(screen.getByRole('button', { name: 'Decrement' })).toHaveAttribute(
        'aria-controls',
        input.id,
      );
      expect(screen.getByRole('button', { name: 'Increment' })).toHaveAttribute(
        'aria-controls',
        input.id,
      );
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Field label="Email" error="Required">
          <NumberInput defaultValue={1} />
        </Field>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('outside a Field', () => {
    it('shows the error tone when aria-invalid', () => {
      render(<NumberInput aria-label="Guests" aria-invalid />);
      expect(wrapperOf(screen.getByRole('spinbutton', { name: 'Guests' }))).toHaveClass(
        'border-err',
      );
    });

    it('does not show the error tone without aria-invalid', () => {
      render(<NumberInput aria-label="Guests" />);
      expect(wrapperOf(screen.getByRole('spinbutton', { name: 'Guests' }))).not.toHaveClass(
        'border-err',
      );
    });

    it("points its stepper buttons' aria-controls at the id it generates", () => {
      render(<NumberInput aria-label="Guests" defaultValue={2} />);
      const input = screen.getByRole('spinbutton', { name: 'Guests' });
      expect(input.id).not.toBe('');
      expect(screen.getByRole('button', { name: 'Increment' })).toHaveAttribute(
        'aria-controls',
        input.id,
      );
    });
  });
});

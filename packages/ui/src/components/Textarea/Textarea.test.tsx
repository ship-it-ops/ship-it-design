import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../Field';

import { Textarea } from './Textarea';

describe('Textarea', () => {
  it('accepts typing', async () => {
    render(<Textarea placeholder="describe" />);
    const t = screen.getByPlaceholderText('describe');
    await userEvent.type(t, 'hello');
    expect(t).toHaveValue('hello');
  });

  it('marks aria-invalid when error', () => {
    render(<Textarea placeholder="x" error />);
    expect(screen.getByPlaceholderText('x')).toHaveAttribute('aria-invalid', 'true');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <>
        <label htmlFor="desc">Description</label>
        <Textarea id="desc" placeholder="…" />
      </>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  describe('in a Field', () => {
    it('is named by the label, described by the error, invalid, and in its error tone', () => {
      render(
        <Field label="Email" error="Required">
          <Textarea />
        </Field>,
      );
      const textarea = screen.getByRole('textbox', { name: /Email/ });
      expect(textarea).toHaveAccessibleDescription('Required');
      expect(textarea).toHaveAttribute('aria-invalid', 'true');
      expect(textarea).toHaveClass('border-err');
    });

    it('is announced as required in a required field', () => {
      render(
        <Field label="Email" required>
          <Textarea />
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
          <Textarea />
        </Field>,
      );
      const textarea = screen.getByRole('textbox', { name: /Email/ });
      expect(textarea).toHaveAccessibleDescription('We never share it');
      expect(textarea).not.toHaveAttribute('aria-invalid');
      expect(textarea).not.toHaveClass('border-err');
    });

    it('keeps aria-invalid from its own error prop in a field without an error', () => {
      render(
        <Field label="Email">
          <Textarea error />
        </Field>,
      );
      const textarea = screen.getByRole('textbox', { name: /Email/ });
      expect(textarea).toHaveAttribute('aria-invalid', 'true');
      expect(textarea).toHaveClass('border-err');
    });

    it("keeps aria-invalid from its own error prop when a render prop's undefined aria-invalid is spread onto it", () => {
      render(<Field label="Email">{(p) => <Textarea error {...p} />}</Field>);
      expect(screen.getByRole('textbox', { name: /Email/ })).toHaveAttribute(
        'aria-invalid',
        'true',
      );
    });

    it('has no a11y violations', async () => {
      const { container } = render(
        <Field label="Email" error="Required">
          <Textarea />
        </Field>,
      );
      expect(await axe(container)).toHaveNoViolations();
    });
  });

  describe('outside a Field', () => {
    it('shows the error tone when aria-invalid', () => {
      render(<Textarea aria-label="Notes" aria-invalid />);
      expect(screen.getByRole('textbox', { name: 'Notes' })).toHaveClass('border-err');
    });

    it('does not show the error tone without aria-invalid', () => {
      render(<Textarea aria-label="Notes" />);
      expect(screen.getByRole('textbox', { name: 'Notes' })).not.toHaveClass('border-err');
    });
  });
});

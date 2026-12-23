import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../../components/Field';
import { resolvedSizes } from '../../test/resolve-styles';

import { PhoneInput } from './PhoneInput';

/** The national-number input; the country trigger is a combobox. */
const nationalInput = () => screen.getByRole('textbox');

/** The element that draws the border around the country trigger and the input. */
const frame = () => nationalInput().parentElement!;

describe('PhoneInput', () => {
  it('emits E.164 on national-number input', async () => {
    const handle = vi.fn();
    render(<PhoneInput onValueChange={handle} />);
    await userEvent.type(screen.getByLabelText('Phone number'), '4155550100');
    expect(handle).toHaveBeenLastCalledWith('+14155550100');
  });

  it('strips non-digits from the national number', async () => {
    const handle = vi.fn();
    render(<PhoneInput onValueChange={handle} />);
    await userEvent.type(screen.getByLabelText('Phone number'), '(415) 555-0100');
    expect(handle).toHaveBeenLastCalledWith('+14155550100');
  });

  it('parses an initial E.164 value', () => {
    render(<PhoneInput value="+442079460000" />);
    expect(screen.getByLabelText('Phone number')).toHaveValue('2079460000');
  });

  /*
   * Regression: country/national were initialized once at mount, so a
   * controlled-mode prop change (form reset, route restore) used to leave
   * the visible inputs stale while `committed` updated correctly.
   */
  it('re-syncs the visible inputs when the controlled value changes', () => {
    const { rerender } = render(<PhoneInput value="+14155550100" />);
    expect(screen.getByLabelText('Phone number')).toHaveValue('4155550100');

    rerender(<PhoneInput value="+442079460000" />);
    expect(screen.getByLabelText('Phone number')).toHaveValue('2079460000');

    rerender(<PhoneInput value="" />);
    expect(screen.getByLabelText('Phone number')).toHaveValue('');
  });

  it('forwards id to the inner tel input so a label can target it', () => {
    render(
      <>
        <label htmlFor="phone">Phone</label>
        <PhoneInput id="phone" />
      </>,
    );
    const input = screen.getByLabelText('Phone number');
    expect(input).toHaveAttribute('id', 'phone');
    // The external <label htmlFor="phone"> now resolves to this input.
    expect(screen.getByLabelText('Phone')).toBe(input);
  });

  it("threads a Field render-prop's generated id and aria wiring to the input", () => {
    render(
      <Field label="Mobile" error="Required">
        {(p) => <PhoneInput {...p} />}
      </Field>,
    );
    const input = screen.getByLabelText('Mobile');
    expect(input).toHaveAttribute('id');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAttribute('aria-describedby');
  });

  it('holds the country trigger at its comfortable height inside a touch scope', async () => {
    render(
      <div data-density="touch">
        <PhoneInput />
      </div>,
    );
    const trigger = screen.getByRole('combobox');
    expect(await resolvedSizes(trigger)).toMatchObject({ height: '34px' });
    expect(trigger.closest('[data-density]')).toHaveAttribute('data-density', 'comfortable');
  });

  it('has no a11y violations', async () => {
    const { container } = render(<PhoneInput />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('frames the input in the error colour when given aria-invalid', () => {
    render(<PhoneInput aria-invalid />);
    expect(frame()).toHaveClass('border-err');
    expect(frame()).not.toHaveClass('border-border');
  });

  it('frames the input in the normal colour without aria-invalid', () => {
    render(<PhoneInput />);
    expect(frame()).not.toHaveClass('border-err');
  });

  it('is named "Phone number" outside a Field', () => {
    render(<PhoneInput />);
    expect(nationalInput()).toHaveAccessibleName('Phone number');
  });

  it('shows the forced-colours focus outline on its frame, not on the input inside it', () => {
    render(<PhoneInput />);
    expect(frame()).toHaveClass('focus-within:ring-[3px]', 'focus-within:outline-hidden');
    expect(screen.getByRole('textbox', { name: 'Phone number' })).toHaveClass(
      'forced-colors:!outline-none',
    );
  });

  it("draws the country trigger's focus ring and outline inside it, where the clipping frame leaves them whole", () => {
    render(<PhoneInput />);
    expect(screen.getByRole('combobox', { name: 'Country' })).toHaveClass(
      'focus-visible:ring-inset',
      'focus-visible:-outline-offset-2',
    );
  });
});

describe('PhoneInput in a Field', () => {
  it('is named by the label', () => {
    render(
      <Field label="Mobile">
        <PhoneInput />
      </Field>,
    );
    expect(nationalInput()).toHaveAccessibleName(/Mobile/);
  });

  it("is described by the field's error, marked invalid and framed in the error colour", () => {
    render(
      <Field label="Mobile" error="Enter a mobile number">
        <PhoneInput />
      </Field>,
    );
    expect(nationalInput()).toHaveAccessibleDescription('Enter a mobile number');
    expect(nationalInput()).toHaveAttribute('aria-invalid', 'true');
    expect(frame()).toHaveClass('border-err');
  });

  it('leaves the country trigger out of the field: still named "Country", with an id of its own', () => {
    render(
      <Field label="Mobile">
        <PhoneInput />
      </Field>,
    );
    const fieldId = screen.getByText('Mobile').closest('label')!.htmlFor;
    expect(fieldId).not.toBe('');
    expect(nationalInput()).toHaveAttribute('id', fieldId);
    const trigger = screen.getByRole('combobox');
    expect(trigger).toHaveAccessibleName('Country');
    expect(trigger.id).not.toBe(nationalInput().id);
    expect(trigger.id.startsWith(fieldId)).toBe(false);
  });

  it('keeps "Phone number" as its name in a field without a label', () => {
    render(
      <Field hint="We text the code here">
        <PhoneInput />
      </Field>,
    );
    expect(nationalInput()).toHaveAccessibleName('Phone number');
    expect(nationalInput()).toHaveAccessibleDescription('We text the code here');
  });

  it('has no a11y violations', async () => {
    const { container } = render(
      <Field label="Mobile" hint="We text the code here" error="Enter a mobile number" required>
        <PhoneInput />
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });
});

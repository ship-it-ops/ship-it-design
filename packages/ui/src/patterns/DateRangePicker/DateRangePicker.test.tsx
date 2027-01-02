import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../../components/Field';
import { Select } from '../../components/Select';

import { DateRangePicker } from './DateRangePicker';

/** The class that sets an element's height, such as `h-[var(--field-h-md)]`. */
const heightClassOf = (element: HTMLElement) =>
  Array.from(element.classList).filter((name) => name.startsWith('h-'));

describe('DateRangePicker', () => {
  it('renders the placeholder when empty', () => {
    render(<DateRangePicker aria-label="Trip dates" />);
    expect(screen.getByRole('button', { name: 'Trip dates' })).toHaveTextContent('Pickup → Return');
  });

  it('opens the calendar popover on click', async () => {
    render(<DateRangePicker aria-label="Trip dates" />);
    await userEvent.click(screen.getByRole('button', { name: 'Trip dates' }));
    expect(screen.getAllByRole('grid').length).toBeGreaterThan(0);
  });

  it('selects a from/to range', async () => {
    // Anchor `new Date()` (the picker initializes its visible month from
    // today's date) so the test is stable regardless of when CI runs.
    // Only fake `Date` — setTimeout / queueMicrotask stay real so
    // `userEvent` continues to work without `advanceTimers` plumbing.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 4, 1)); // May 1, 2026
    try {
      const handle = vi.fn();
      const may = new Date(2026, 4, 1);
      render(
        <DateRangePicker
          aria-label="Trip dates"
          onValueChange={handle}
          defaultValue={{ from: may }}
        />,
      );
      await userEvent.click(screen.getByRole('button', { name: 'Trip dates' }));
      // Click May 10, 2026 → completes the range
      const may10 = screen.getAllByLabelText('Sun May 10 2026')[0]!;
      await userEvent.click(may10);
      expect(handle).toHaveBeenLastCalledWith({ from: may, to: expect.any(Date) });
    } finally {
      vi.useRealTimers();
    }
  });

  it('has no a11y violations', async () => {
    const { container } = render(<DateRangePicker aria-label="Trip dates" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('is described by the ids given in aria-describedby', () => {
    render(
      <>
        <span id="trip-note">Up to 30 days</span>
        <DateRangePicker aria-describedby="trip-note" />
      </>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Up to 30 days');
  });

  it('shows the error border when given aria-invalid', () => {
    render(<DateRangePicker aria-invalid />);
    expect(screen.getByRole('button')).toHaveClass('border-err');
  });

  it('is named by its placeholder outside a Field', () => {
    render(<DateRangePicker />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Pickup → Return');
  });

  // jsdom has no layout and loads no Tailwind CSS, so the classes are asserted.
  it('aligns the text of the trigger to the start, whichever side that is', () => {
    render(<DateRangePicker />);
    const trigger = screen.getByRole('button', { name: 'Pickup → Return' });
    expect(trigger).toHaveClass('text-start');
    expect(trigger).not.toHaveClass('text-left');
  });

  // In a right-to-left paragraph two dates in digits change places, and `→` is
  // not mirrored, so it would point from the second date back to the first.
  // jsdom lays nothing out, so the element that keeps the range together is asserted.
  it.each([
    ['a range', { from: new Date(2026, 5, 3), to: new Date(2026, 5, 9) }, '6/3 → 6/9'],
    ['a range with no second date yet', { from: new Date(2026, 5, 3) }, '6/3 → …'],
  ])('draws %s as one left-to-right unit', (_, value, text) => {
    render(
      <div dir="rtl">
        <DateRangePicker
          aria-label="Trip dates"
          value={value}
          format={(date) => `${date.getMonth() + 1}/${date.getDate()}`}
        />
      </div>,
    );
    const range = screen.getByText(text);
    expect(range.tagName).toBe('BDI');
    expect(range).toHaveAttribute('dir', 'ltr');
    expect(screen.getByRole('button', { name: 'Trip dates' })).toHaveTextContent(text);
  });

  it('leaves the placeholder to the direction of the page', () => {
    render(<DateRangePicker aria-label="Trip dates" />);
    const trigger = screen.getByRole('button', { name: 'Trip dates' });
    expect(screen.getByText('Pickup → Return').tagName).toBe('SPAN');
    expect(trigger.querySelector('bdi')).toBeNull();
  });
});

describe('DateRangePicker in a Field', () => {
  const trigger = () => screen.getByRole('button');
  const formatDate = (date: Date) => date.toDateString();

  it('is named by the label and then its range', () => {
    render(
      <Field label="Trip dates">
        <DateRangePicker
          value={{ from: new Date(2026, 4, 1), to: new Date(2026, 4, 10) }}
          format={formatDate}
        />
      </Field>,
    );
    expect(trigger()).toHaveAccessibleName('Trip dates Fri May 01 2026 → Sun May 10 2026');
  });

  it('is named by the label and then the placeholder when no range is chosen', () => {
    render(
      <Field label="Trip dates">
        <DateRangePicker />
      </Field>,
    );
    expect(trigger()).toHaveAccessibleName('Trip dates Pickup → Return');
  });

  it("is described by the field's error, marked invalid and drawn in the error colour", () => {
    render(
      <Field label="Trip dates" error="Pick a date">
        <DateRangePicker />
      </Field>,
    );
    expect(trigger()).toHaveAccessibleDescription('Pick a date');
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    expect(trigger()).toHaveClass('border-err');
    expect(trigger()).not.toHaveClass('border-border');
  });

  it('takes no aria-required from a required field', () => {
    render(
      <Field label="Trip dates" required>
        <DateRangePicker />
      </Field>,
    );
    expect(trigger()).not.toHaveAttribute('aria-required');
  });

  it('keeps its placeholder as its name in a field without a label', () => {
    render(
      <Field hint="Up to 30 days">
        <DateRangePicker />
      </Field>,
    );
    expect(trigger()).toHaveAccessibleName('Pickup → Return');
    expect(trigger()).toHaveAccessibleDescription('Up to 30 days');
  });

  it('has no a11y violations (closed)', async () => {
    const { container } = render(
      <Field label="Trip dates" hint="Up to 30 days" error="Pick a date" required>
        <DateRangePicker />
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations (open)', async () => {
    render(
      <Field label="Trip dates" hint="Up to 30 days" error="Pick a date" required>
        <DateRangePicker />
      </Field>,
    );
    await userEvent.click(trigger());
    await screen.findAllByRole('grid');
    // The calendars are portalled to the body. The region rule judges a whole
    // page, where all content sits in landmarks, not a component.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});

// jsdom has no layout and loads no Tailwind CSS, so the classes are asserted.
describe('DateRangePicker size', () => {
  it.each(['sm', 'md', 'lg'] as const)('is as high as a Select at size %s', (size) => {
    render(
      <>
        <Select aria-label="Env" options={['A', 'B']} size={size} />
        <DateRangePicker aria-label="Trip dates" size={size} />
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Trip dates' });
    const height = heightClassOf(screen.getByRole('combobox', { name: 'Env' }));
    expect(height).toEqual([`h-[var(--field-h-${size})]`]);
    expect(heightClassOf(trigger)).toEqual(height);
    expect(trigger).toHaveClass(
      `px-[var(--field-px-${size})]`,
      `text-[length:var(--field-text-${size})]`,
      'rounded-[var(--field-radius)]',
    );
    expect(trigger).not.toHaveClass('px-3');
    expect(trigger).not.toHaveClass('py-2');
    expect(trigger).not.toHaveClass('rounded-md');
    expect(trigger).not.toHaveClass('min-h-[var(--picker-min-h)]');
  });

  it('keeps its padding and takes a minimum height from the density without one', () => {
    render(<DateRangePicker aria-label="Trip dates" />);
    const trigger = screen.getByRole('button', { name: 'Trip dates' });
    expect(trigger).toHaveClass(
      'min-h-[var(--picker-min-h)]',
      'text-[length:var(--field-text-md)]',
      'rounded-md',
      'px-3',
      'py-2',
    );
    expect(heightClassOf(trigger)).toEqual([]);
  });
});

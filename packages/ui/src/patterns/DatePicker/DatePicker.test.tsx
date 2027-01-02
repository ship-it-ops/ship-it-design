import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { axe } from 'vitest-axe';

import { Field } from '../../components/Field';
import { Select } from '../../components/Select';

import { Calendar } from './Calendar';
import { DatePicker, type DatePickerProps } from './DatePicker';

/** The class that sets an element's height, such as `h-[var(--field-h-md)]`. */
const heightClassOf = (element: HTMLElement) =>
  Array.from(element.classList).filter((name) => name.startsWith('h-'));

describe('Calendar', () => {
  it('renders the visible month', () => {
    render(<Calendar defaultMonth={3} defaultYear={2026} />);
    expect(screen.getByText('Apr 2026')).toBeInTheDocument();
  });

  it('selects on day click', async () => {
    const onValueChange = vi.fn();
    render(<Calendar defaultMonth={3} defaultYear={2026} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button', { name: /Apr 15 2026/ }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    const arg = onValueChange.mock.calls[0]![0] as Date;
    expect(arg.getDate()).toBe(15);
    expect(arg.getMonth()).toBe(3);
    expect(arg.getFullYear()).toBe(2026);
  });

  it('navigates months', async () => {
    render(<Calendar defaultMonth={3} defaultYear={2026} />);
    await userEvent.click(screen.getByRole('button', { name: 'Next month' }));
    expect(screen.getByText('May 2026')).toBeInTheDocument();
  });

  it('has no a11y violations', async () => {
    const { container } = render(<Calendar defaultMonth={3} defaultYear={2026} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('supports arrow-key navigation with roving tabindex', async () => {
    render(<Calendar defaultMonth={3} defaultYear={2026} defaultValue={new Date(2026, 3, 15)} />);
    // Selected day starts as the focused/tabbable cell.
    const apr15 = screen.getByRole('button', { name: /Apr 15 2026/ });
    expect(apr15).toHaveAttribute('tabindex', '0');
    apr15.focus();
    expect(apr15).toHaveFocus();

    // ArrowRight moves focus to the next day.
    await userEvent.keyboard('{ArrowRight}');
    const apr16 = screen.getByRole('button', { name: /Apr 16 2026/ });
    expect(apr16).toHaveFocus();
    expect(apr16).toHaveAttribute('tabindex', '0');
    expect(apr15).toHaveAttribute('tabindex', '-1');

    // ArrowDown moves a week forward.
    await userEvent.keyboard('{ArrowDown}');
    const apr23 = screen.getByRole('button', { name: /Apr 23 2026/ });
    expect(apr23).toHaveFocus();

    // PageDown moves to the next month and focuses the equivalent day.
    await userEvent.keyboard('{PageDown}');
    expect(screen.getByText('May 2026')).toBeInTheDocument();
    const may23 = screen.getByRole('button', { name: /May 23 2026/ });
    expect(may23).toHaveFocus();
  });
});

describe('DatePicker', () => {
  it('shows the placeholder when empty', () => {
    render(<DatePicker placeholder="Pick a date" />);
    expect(screen.getByRole('button')).toHaveTextContent('Pick a date');
  });

  it('opens the calendar and lets you select a date', async () => {
    const onValueChange = vi.fn();
    render(<DatePicker defaultValue={new Date(2026, 3, 1)} onValueChange={onValueChange} />);
    await userEvent.click(screen.getByRole('button'));
    await userEvent.click(await screen.findByRole('button', { name: /Apr 15 2026/ }));
    expect(onValueChange).toHaveBeenCalledTimes(1);
    const arg = onValueChange.mock.calls[0]![0] as Date;
    expect(arg.getDate()).toBe(15);
  });

  it('has no a11y violations (closed)', async () => {
    const { container } = render(<DatePicker placeholder="Pick a date" />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations (open)', async () => {
    const { container } = render(<DatePicker defaultValue={new Date(2026, 3, 1)} />);
    await userEvent.click(screen.getByRole('button'));
    // Wait until the calendar grid has rendered before scanning.
    await screen.findByRole('button', { name: /Apr 15 2026/ });
    expect(await axe(container)).toHaveNoViolations();
  });

  it('is described by the ids given in aria-describedby', () => {
    render(
      <>
        <span id="date-note">Weekdays only</span>
        <DatePicker aria-describedby="date-note" />
      </>,
    );
    expect(screen.getByRole('button')).toHaveAccessibleDescription('Weekdays only');
  });

  it('shows the error border when given aria-invalid', () => {
    render(<DatePicker aria-invalid />);
    expect(screen.getByRole('button')).toHaveClass('border-err');
  });

  it('is named by its placeholder outside a Field', () => {
    render(<DatePicker />);
    expect(screen.getByRole('button')).toHaveAccessibleName('Pick a date');
  });

  // jsdom has no layout and loads no Tailwind CSS, so the classes are asserted.
  it('aligns the text of the trigger to the start, whichever side that is', () => {
    render(<DatePicker />);
    const trigger = screen.getByRole('button', { name: 'Pick a date' });
    expect(trigger).toHaveClass('text-start');
    expect(trigger).not.toHaveClass('text-left');
  });
});

describe('DatePicker in a Field', () => {
  const trigger = () => screen.getByRole('button');
  const formatDate = (date: Date) => date.toDateString();

  it('is named by the label and then its date', () => {
    render(
      <Field label="Start date">
        <DatePicker value={new Date(2026, 3, 15)} format={formatDate} />
      </Field>,
    );
    expect(trigger()).toHaveAccessibleName('Start date Wed Apr 15 2026');
  });

  it('is named by the label and then the placeholder when no date is chosen', () => {
    render(
      <Field label="Start date">
        <DatePicker />
      </Field>,
    );
    expect(trigger()).toHaveAccessibleName('Start date Pick a date');
  });

  it("is described by the field's error, marked invalid and drawn in the error colour", () => {
    render(
      <Field label="Start date" error="Pick a date">
        <DatePicker />
      </Field>,
    );
    expect(trigger()).toHaveAccessibleDescription('Pick a date');
    expect(trigger()).toHaveAttribute('aria-invalid', 'true');
    expect(trigger()).toHaveClass('border-err');
    expect(trigger()).not.toHaveClass('border-border');
  });

  it('takes no aria-required from a required field', () => {
    render(
      <Field label="Start date" required>
        <DatePicker />
      </Field>,
    );
    expect(trigger()).not.toHaveAttribute('aria-required');
  });

  it('keeps its placeholder as its name in a field without a label', () => {
    render(
      <Field hint="Used on the invoice">
        <DatePicker />
      </Field>,
    );
    expect(trigger()).toHaveAccessibleName('Pick a date');
    expect(trigger()).toHaveAccessibleDescription('Used on the invoice');
  });

  it('has no a11y violations (closed)', async () => {
    const { container } = render(
      <Field label="Start date" hint="Used on the invoice" error="Pick a date" required>
        <DatePicker />
      </Field>,
    );
    expect(await axe(container)).toHaveNoViolations();
  });

  it('has no a11y violations (open)', async () => {
    render(
      <Field label="Start date" hint="Used on the invoice" error="Pick a date" required>
        <DatePicker defaultValue={new Date(2026, 3, 1)} />
      </Field>,
    );
    await userEvent.click(trigger());
    await screen.findByRole('button', { name: /Apr 15 2026/ });
    // The calendar is portalled to the body. The region rule judges a whole
    // page, where all content sits in landmarks, not a component.
    expect(
      await axe(document.body, { rules: { region: { enabled: false } } }),
    ).toHaveNoViolations();
  });
});

describe('DatePicker in a form', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  const renderInForm = (props: DatePickerProps) => {
    render(
      <form aria-label="Invoice">
        <DatePicker name="start" {...props} />
      </form>,
    );
    return screen.getByRole<HTMLFormElement>('form', { name: 'Invoice' });
  };

  const submitted = (form: HTMLFormElement) => new FormData(form).get('start');

  describe.each([
    { zone: 'Asia/Dubai', offset: -240 },
    { zone: 'America/Los_Angeles', offset: 420 },
  ])('in $zone', ({ zone, offset }) => {
    it.each([
      { time: 'midnight', hours: 0, minutes: 0 },
      { time: '23:59', hours: 23, minutes: 59 },
    ])('submits the local day of a date at $time', ({ hours, minutes }) => {
      vi.stubEnv('TZ', zone);
      const date = new Date(2026, 3, 15, hours, minutes);
      // Shows that the stubbed time zone is the one in use.
      expect(date.getTimezoneOffset()).toBe(offset);
      expect(submitted(renderInForm({ defaultValue: date }))).toBe('2026-04-15');
    });

    it('submits the day pressed in the calendar', async () => {
      vi.stubEnv('TZ', zone);
      const form = renderInForm({ defaultValue: new Date(2026, 3, 1) });
      await userEvent.click(screen.getByRole('button'));
      await userEvent.click(await screen.findByRole('button', { name: /Apr 15 2026/ }));
      expect(submitted(form)).toBe('2026-04-15');
    });
  });

  it('submits an empty value when nothing is chosen', () => {
    expect(submitted(renderInForm({}))).toBe('');
  });

  it('submits an empty value for an invalid date', () => {
    expect(submitted(renderInForm({ defaultValue: new Date(NaN) }))).toBe('');
  });

  it('writes the year in four digits', () => {
    expect(submitted(renderInForm({ defaultValue: new Date(987, 0, 2) }))).toBe('0987-01-02');
  });

  it('submits nothing when disabled', () => {
    const form = renderInForm({ defaultValue: new Date(2026, 3, 15), disabled: true });
    expect(new FormData(form).has('start')).toBe(false);
  });
});

// jsdom has no layout and loads no Tailwind CSS, so the classes are asserted.
describe('DatePicker size', () => {
  it.each(['sm', 'md', 'lg'] as const)('is as high as a Select at size %s', (size) => {
    render(
      <>
        <Select aria-label="Env" options={['A', 'B']} size={size} />
        <DatePicker aria-label="Start date" size={size} />
      </>,
    );
    const trigger = screen.getByRole('button', { name: 'Start date' });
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
    render(<DatePicker aria-label="Start date" />);
    const trigger = screen.getByRole('button', { name: 'Start date' });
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

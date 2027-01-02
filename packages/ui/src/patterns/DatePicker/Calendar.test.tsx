import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { Calendar } from './Calendar';

/** April 2026 with the 15th selected, which is the day that takes focus. */
const april = <Calendar defaultMonth={3} defaultYear={2026} defaultValue={new Date(2026, 3, 15)} />;

/** The button of a day of April 2026, which the calendar names by its date. */
const day = (date: 14 | 15 | 16) =>
  screen.getByRole('button', { name: new RegExp(`Apr ${date} 2026`) });

// The week grid is mirrored in right-to-left, so the day after is drawn on the
// left. The document stays left-to-right here, so only the direction drawn at
// the calendar can tell the two apart.
describe('Calendar: Left and Right arrows follow the direction the grid is drawn in', () => {
  it('in right-to-left, ArrowLeft moves focus to the next day', async () => {
    render(<div dir="rtl">{april}</div>);
    day(15).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(day(16)).toHaveFocus();
    expect(day(16)).toHaveAttribute('tabindex', '0');
    expect(day(15)).toHaveAttribute('tabindex', '-1');
  });

  it('in left-to-right, ArrowLeft moves focus to the day before', async () => {
    render(april);
    day(15).focus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(day(14)).toHaveFocus();
  });

  it('in right-to-left, ArrowRight moves focus to the day before', async () => {
    render(<div dir="rtl">{april}</div>);
    day(15).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(day(14)).toHaveFocus();
    expect(day(14)).toHaveAttribute('tabindex', '0');
    expect(day(15)).toHaveAttribute('tabindex', '-1');
  });

  it('in left-to-right, ArrowRight moves focus to the next day', async () => {
    render(april);
    day(15).focus();
    await userEvent.keyboard('{ArrowRight}');
    expect(day(16)).toHaveFocus();
  });
});

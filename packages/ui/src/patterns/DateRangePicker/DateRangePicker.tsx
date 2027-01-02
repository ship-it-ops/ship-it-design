'use client';

import * as RadixPopover from '@radix-ui/react-popover';
import { Glyph } from '@ship-it-ui/icons/glyph';
import { calendar as calendarGlyph } from '@ship-it-ui/icons/glyphs';
import { forwardRef, useId, useState, type AriaAttributes, type ReactNode } from 'react';

import { useFieldControl } from '../../components/Field';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { FIELD_SIZE_CLASSES, type FieldSize } from '../../utils/field-size';
import { withStickyTriggerFocus } from '../../utils/sticky-focus';
import { Calendar, type DateRange } from '../DatePicker/Calendar';

/**
 * DateRangePicker — a button trigger that opens a popover with one or two
 * adjacent `Calendar` grids in `mode="range"`. The anchor of every
 * car-rental booking: pickup → return.
 *
 * The trigger draws a chosen range left to right on any page, first date to
 * second, so its `→` points the same way on a right-to-left one.
 *
 * As a plain child of a `Field` it binds to it: the field's label names it,
 * followed by the range or placeholder it shows, and the field's hint and
 * error describe it.
 */

export interface DateRangePickerProps {
  value?: DateRange;
  defaultValue?: DateRange;
  onValueChange?: (range: DateRange) => void;
  /** Number of months shown side-by-side. Default `2` for desktop, `1` for mobile. */
  months?: 1 | 2;
  /** Placeholder shown when no range is set. */
  placeholder?: string;
  /** Custom formatter. Default uses each date's `toLocaleDateString()`. */
  format?: (d: Date) => string;
  /** Pixel width of the trigger. */
  width?: number | string;
  /**
   * The trigger's height, side padding, text size and corners: those of a `Select`
   * or an `Input` of the same `size`. Without it the trigger keeps its own padding,
   * and is at least 52px high at touch density.
   */
  size?: FieldSize;
  disabled?: boolean;
  /** Optional disable predicate forwarded to each Calendar. */
  isDateDisabled?: (date: Date) => boolean;
  'aria-label'?: string;
  /** IDs of the elements describing the trigger, such as a `Field`'s hint or error. */
  'aria-describedby'?: string;
  /**
   * Marks the chosen range as invalid, as a `Field` with an error does, and
   * draws the trigger in the error colour.
   */
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  id?: string;
}

const defaultFormat = (d: Date) => d.toLocaleDateString();

function nextMonth(month: number, year: number): { month: number; year: number } {
  if (month === 11) return { month: 0, year: year + 1 };
  return { month: month + 1, year };
}

export const DateRangePicker = forwardRef<HTMLButtonElement, DateRangePickerProps>(
  function DateRangePicker(
    {
      value: valueProp,
      defaultValue,
      onValueChange,
      months = 2,
      placeholder = 'Pickup → Return',
      format = defaultFormat,
      width = 320,
      size,
      disabled,
      isDateDisabled,
      'aria-label': ariaLabel,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      id,
    },
    ref,
  ) {
    const [open, setOpen] = useState(false);
    const [value, setValue] = useControllableState<DateRange>({
      value: valueProp,
      defaultValue: defaultValue ?? {},
      onChange: onValueChange,
    });
    const { controlProps, invalid, labelled } = useFieldControl(
      {
        id,
        'aria-label': ariaLabel,
        'aria-describedby': ariaDescribedBy,
        'aria-invalid': ariaInvalid,
      },
      'button',
    );

    // The picker takes no `aria-labelledby` of its own, so one here points at
    // the field's label. Naming the button by that label alone would hide the
    // range it shows, so the name is the label followed by the shown value.
    const valueId = useId();
    const fieldLabelId = controlProps['aria-labelledby'];
    const labelledBy = fieldLabelId && `${fieldLabelId} ${valueId}`;
    const label = controlProps['aria-label'] ?? (labelled ? undefined : placeholder);

    const now = new Date();
    const [leftMonth, setLeftMonth] = useState(now.getMonth());
    const [leftYear, setLeftYear] = useState(now.getFullYear());
    const right = nextMonth(leftMonth, leftYear);

    const range =
      value?.from && value.to
        ? `${format(value.from)} → ${format(value.to)}`
        : value?.from
          ? `${format(value.from)} → …`
          : undefined;
    // A range is one left-to-right unit on any page. Left to a right-to-left
    // paragraph, two dates written in digits change places, and `→` is not a
    // mirrored character, so it would point from the second date to the first.
    const display: ReactNode = range === undefined ? placeholder : <bdi dir="ltr">{range}</bdi>;

    return (
      <RadixPopover.Root open={open} onOpenChange={setOpen}>
        <RadixPopover.Trigger asChild>
          <button
            ref={ref}
            type="button"
            disabled={disabled}
            {...controlProps}
            aria-label={label}
            aria-labelledby={labelledBy}
            className={cn(
              'bg-panel text-text flex cursor-pointer items-center gap-2 border text-start outline-none',
              size
                ? [FIELD_SIZE_CLASSES[size], 'rounded-[var(--field-radius)]']
                : 'min-h-[var(--picker-min-h)] rounded-md px-3 py-2 text-[length:var(--field-text-md)]',
              'transition-[border,box-shadow] duration-(--duration-micro)',
              'hover:bg-panel-2',
              'focus-visible:ring-[3px]',
              invalid
                ? 'border-err focus-visible:border-err focus-visible:ring-err/30'
                : 'border-border focus-visible:border-focus-ring focus-visible:ring-accent-dim',
              'disabled:cursor-not-allowed disabled:opacity-40',
            )}
            style={{ width }}
          >
            <Glyph
              icon={calendarGlyph}
              size={14}
              className={cn(value?.from ? 'text-accent-text' : 'text-text-dim', 'shrink-0')}
            />
            <span id={valueId} className={cn('flex-1 truncate', !value?.from && 'text-text-dim')}>
              {display}
            </span>
          </button>
        </RadixPopover.Trigger>
        <RadixPopover.Portal>
          <RadixPopover.Content
            onCloseAutoFocus={withStickyTriggerFocus()}
            // Radix renders the popover as a dialog, which needs a name: the
            // field's label, or else the trigger's own name.
            aria-labelledby={fieldLabelId}
            aria-label={label}
            sideOffset={6}
            align="start"
            className="bg-panel border-border rounded-md border p-0 shadow-lg outline-none"
          >
            <div className="flex gap-2 p-2">
              <Calendar
                mode="range"
                range={value}
                onRangeChange={setValue}
                month={leftMonth}
                year={leftYear}
                onVisibleMonthChange={({ month, year }) => {
                  setLeftMonth(month);
                  setLeftYear(year);
                }}
                isDateDisabled={isDateDisabled}
                className="!border-0 !p-2 !shadow-none"
              />
              {months === 2 && (
                <Calendar
                  mode="range"
                  range={value}
                  onRangeChange={setValue}
                  month={right.month}
                  year={right.year}
                  isDateDisabled={isDateDisabled}
                  className="!border-0 !p-2 !shadow-none"
                />
              )}
            </div>
          </RadixPopover.Content>
        </RadixPopover.Portal>
      </RadixPopover.Root>
    );
  },
);

DateRangePicker.displayName = 'DateRangePicker';

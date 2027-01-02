'use client';

import * as RadixPopover from '@radix-ui/react-popover';
import { forwardRef, useId, useState, type AriaAttributes, type ReactNode } from 'react';

import { useFieldControl } from '../../components/Field';
import { useControllableState } from '../../hooks/useControllableState';
import { cn } from '../../utils/cn';
import { FIELD_SIZE_CLASSES, type FieldSize } from '../../utils/field-size';
import { withStickyTriggerFocus } from '../../utils/sticky-focus';

import { Calendar } from './Calendar';

/**
 * DatePicker — a button-style trigger that opens a popover containing a
 * `Calendar`. Pass `value` / `onValueChange` for the selected date.
 *
 * As a plain child of a `Field` it binds to it: the field's label names it,
 * followed by the date or placeholder it shows, and the field's hint and
 * error describe it.
 */

export interface DatePickerProps {
  value?: Date;
  defaultValue?: Date;
  onValueChange?: (value: Date) => void;
  placeholder?: string;
  /** Format the selected date for display. Default: `toLocaleDateString()`. */
  format?: (date: Date) => string;
  /** Optional disable predicate forwarded to Calendar. */
  isDateDisabled?: (date: Date) => boolean;
  /** Pixel width of the trigger button. Default 200. */
  width?: number | string;
  /**
   * The trigger's height, side padding, text size and corners: those of a `Select`
   * or an `Input` of the same `size`. Without it the trigger keeps its own padding,
   * and is at least 52px high at touch density.
   */
  size?: FieldSize;
  disabled?: boolean;
  /** Content for the trigger when no date is selected. Defaults to `placeholder`. */
  emptyLabel?: ReactNode;
  'aria-label'?: string;
  /** IDs of the elements describing the trigger, such as a `Field`'s hint or error. */
  'aria-describedby'?: string;
  /**
   * Marks the chosen date as invalid, as a `Field` with an error does, and
   * draws the trigger in the error colour.
   */
  'aria-invalid'?: AriaAttributes['aria-invalid'];
  id?: string;
  /**
   * Submits the chosen day with a form under this name, as `2026-04-15`: what a
   * native date input gives. The value is empty when no date is chosen.
   */
  name?: string;
}

const defaultFormat = (d: Date) => d.toLocaleDateString();

/**
 * The day a date falls on in local time, as `2026-04-15`, or `''` for an invalid
 * date. `toISOString()` gives the day in UTC, which can be the day before or after.
 */
function toLocalIsoDay(date: Date) {
  if (Number.isNaN(date.getTime())) return '';
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(function DatePicker(
  {
    value: valueProp,
    defaultValue,
    onValueChange,
    placeholder = 'Pick a date',
    format = defaultFormat,
    isDateDisabled,
    width = 200,
    size,
    disabled,
    emptyLabel,
    'aria-label': ariaLabel,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    id,
    name,
  },
  ref,
) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useControllableState<Date>({
    value: valueProp,
    defaultValue,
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
  // date it shows, so the name is the label followed by the shown value.
  const valueId = useId();
  const fieldLabelId = controlProps['aria-labelledby'];
  const labelledBy = fieldLabelId && `${fieldLabelId} ${valueId}`;
  const label = controlProps['aria-label'] ?? (labelled ? undefined : placeholder);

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
          <span aria-hidden className="text-text-dim">
            ▢
          </span>
          <span id={valueId} className={cn('flex-1 truncate', !value && 'text-text-dim')}>
            {value ? format(value) : (emptyLabel ?? placeholder)}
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
          align="start"
          sideOffset={6}
          className="z-popover outline-none data-[state=open]:animate-[ship-pop-in_140ms_var(--easing-out)]"
        >
          <Calendar
            value={value}
            defaultMonth={value?.getMonth()}
            defaultYear={value?.getFullYear()}
            onValueChange={(date) => {
              setValue(date);
              setOpen(false);
            }}
            isDateDisabled={isDateDisabled}
          />
        </RadixPopover.Content>
      </RadixPopover.Portal>
      {name && (
        <input
          type="hidden"
          name={name}
          value={value ? toLocalIsoDay(value) : ''}
          disabled={disabled}
          readOnly
        />
      )}
    </RadixPopover.Root>
  );
});

DatePicker.displayName = 'DatePicker';

'use client';

import * as RadixPopover from '@radix-ui/react-popover';
import { forwardRef, useId, useState, type AriaAttributes, type ReactNode } from 'react';

import { useFieldControl } from '../../components/Field';
import { useControllableState } from '../../hooks/useControllableState';
import { useStickyTriggerFocus } from '../../hooks/useStickyTriggerFocus';
import { cn } from '../../utils/cn';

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
  name?: string;
}

const defaultFormat = (d: Date) => d.toLocaleDateString();

export const DatePicker = forwardRef<HTMLButtonElement, DatePickerProps>(function DatePicker(
  {
    value: valueProp,
    defaultValue,
    onValueChange,
    placeholder = 'Pick a date',
    format = defaultFormat,
    isDateDisabled,
    width = 200,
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
  const focusProps = useStickyTriggerFocus<HTMLDivElement>(null);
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
            'bg-panel text-text text-body flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-left outline-none',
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
          {...focusProps}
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
        <input type="hidden" name={name} value={value ? value.toISOString() : ''} readOnly />
      )}
    </RadixPopover.Root>
  );
});

DatePicker.displayName = 'DatePicker';

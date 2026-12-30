'use client';

import * as RadixCheckbox from '@radix-ui/react-checkbox';
import { forwardRef, useId, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { TOGGLE_TAP_AREA } from '../../utils/tap-area';

export interface CheckboxProps extends Omit<RadixCheckbox.CheckboxProps, 'asChild' | 'children'> {
  /** Optional inline label rendered to the right of the box. */
  label?: ReactNode;
  /**
   * Inherits the density of the nearest `data-density` scope when omitted.
   * `'comfortable'` renders the desktop checkbox. `'touch'` bumps the box to
   * 22×22 inside a 44pt-min row so the whole label is tappable. When given, it
   * is set as `data-density` on the root, so it also applies to what is inside.
   */
  density?: 'comfortable' | 'touch';
}

/**
 * Tri-state checkbox. Set `checked="indeterminate"` for the dash-mark state used
 * in select-all rows.
 */
export const Checkbox = forwardRef<HTMLButtonElement, CheckboxProps>(function Checkbox(
  { label, density, className, id: idProp, ...props },
  ref,
) {
  const reactId = useId();
  const id = idProp ?? `cb-${reactId}`;

  return (
    <span
      data-density={density}
      className={cn(
        'inline-flex items-center select-none',
        'min-h-[var(--check-min-h)] gap-[var(--check-gap)]',
        // Radix shifts the native input it renders in a form by its own width, to
        // pull it back over the button before it. In this flex box the input starts at
        // the start edge already, and the shift would put it outside the box.
        '[&>input]:transform-none!',
        props.disabled && 'cursor-not-allowed opacity-40',
        className,
      )}
    >
      <RadixCheckbox.Root
        ref={ref}
        id={id}
        className={cn(
          'relative grid place-items-center',
          TOGGLE_TAP_AREA,
          'h-[var(--check-size)] w-[var(--check-size)] rounded-[var(--check-radius)] border-[length:var(--check-border)]',
          'bg-panel border-border-strong',
          'data-[state=checked]:bg-primary data-[state=checked]:border-primary',
          'data-[state=indeterminate]:bg-primary data-[state=indeterminate]:border-primary',
          'transition-[background,border-color] duration-(--duration-micro)',
          'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
        )}
        {...props}
      >
        <RadixCheckbox.Indicator
          className={cn('text-on-primary leading-none', 'text-[length:var(--check-mark-text)]')}
        >
          {props.checked === 'indeterminate' ? '−' : '✓'}
        </RadixCheckbox.Indicator>
      </RadixCheckbox.Root>
      {label && (
        <label htmlFor={id} className="cursor-pointer text-[length:var(--control-label-text)]">
          {label}
        </label>
      )}
    </span>
  );
});

Checkbox.displayName = 'Checkbox';

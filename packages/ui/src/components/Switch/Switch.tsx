'use client';

import * as RadixSwitch from '@radix-ui/react-switch';
import { forwardRef, useId, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { FLIP_IN_RTL } from '../../utils/direction';
import { TOGGLE_TAP_AREA } from '../../utils/tap-area';
import { useFieldControl } from '../Field';

export interface SwitchProps extends Omit<RadixSwitch.SwitchProps, 'asChild' | 'children'> {
  /**
   * Optional inline label rendered after the switch (on its right in a
   * left-to-right page).
   */
  label?: ReactNode;
  /** Visual size. Default `md`. */
  size?: 'sm' | 'md';
  /**
   * Inherits the density of the nearest `data-density` scope when omitted.
   * `'comfortable'` renders the desktop switch. `'touch'` swaps to the mobile
   * track/thumb dimensions (50×30) for thumb-friendly toggling. When given, it
   * is set as `data-density` on the root, so it also applies to what is inside.
   */
  density?: 'comfortable' | 'touch';
}

const trackClasses = {
  sm: 'h-[var(--switch-track-h-sm)] w-[var(--switch-track-w-sm)]',
  md: 'h-[var(--switch-track-h-md)] w-[var(--switch-track-w-md)]',
} as const;

const thumbClasses = {
  sm: 'h-[var(--switch-thumb-sm)] w-[var(--switch-thumb-sm)] data-[state=checked]:translate-x-[var(--switch-travel-sm)]',
  md: 'h-[var(--switch-thumb-md)] w-[var(--switch-thumb-md)] data-[state=checked]:translate-x-[var(--switch-travel-md)]',
} as const;

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  {
    label,
    size = 'md',
    density,
    className,
    id: idProp,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...props
  },
  ref,
) {
  const reactId = useId();
  const { controlProps, invalid } = useFieldControl(
    {
      id: idProp,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
    },
    label || ariaLabel || ariaLabelledBy ? 'choice' : 'input',
  );
  const id = controlProps.id ?? `sw-${reactId}`;
  const ownLabelId = `sw-${reactId}-label`;
  // A name that came from the field is followed by the control's own words.
  const labelledBy =
    label && ariaLabelledBy === undefined && controlProps['aria-labelledby']
      ? `${controlProps['aria-labelledby']} ${ownLabelId}`
      : controlProps['aria-labelledby'];

  return (
    <span
      data-density={density}
      className={cn(
        'inline-flex min-h-[var(--check-min-h)] items-center gap-2 select-none',
        // Radix shifts the native input it renders in a form by its own width, to
        // pull it back over the button before it. In this flex box the input starts at
        // the start edge already, and the shift would put it outside the box.
        '[&>input]:transform-none!',
        props.disabled && 'cursor-not-allowed opacity-40',
        className,
      )}
    >
      <RadixSwitch.Root
        ref={ref}
        className={cn(
          'relative inline-flex shrink-0 cursor-pointer rounded-full border transition-colors duration-(--duration-micro)',
          'bg-panel-2 border-border data-[state=checked]:bg-primary data-[state=checked]:border-primary',
          invalid && 'border-err data-[state=checked]:border-err',
          'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
          'disabled:cursor-not-allowed',
          // The track looks the same mirrored, so mirroring it in right-to-left
          // changes only the thumb inside it: it rests at the right and moves left.
          FLIP_IN_RTL,
          TOGGLE_TAP_AREA,
          trackClasses[size],
        )}
        {...props}
        {...controlProps}
        id={id}
        aria-labelledby={labelledBy}
      >
        <RadixSwitch.Thumb
          className={cn(
            // `left-[1px]` and the `translate-x` of the travel stay physical on
            // purpose: the track is mirrored in right-to-left, and the thumb with it.
            // A logical side here would turn the thumb around a second time.
            'bg-text absolute top-1/2 left-[1px] -translate-y-1/2 rounded-full shadow-sm',
            'data-[state=checked]:bg-on-primary transition-transform duration-(--duration-micro)',
            thumbClasses[size],
          )}
        />
      </RadixSwitch.Root>
      {label && (
        <label
          id={ownLabelId}
          htmlFor={id}
          className="cursor-pointer text-[length:var(--control-label-text)]"
        >
          {label}
        </label>
      )}
    </span>
  );
});

Switch.displayName = 'Switch';

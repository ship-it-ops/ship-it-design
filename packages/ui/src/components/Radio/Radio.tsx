'use client';

import * as RadixRadio from '@radix-ui/react-radio-group';
import { forwardRef, useId, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { TOGGLE_TAP_AREA } from '../../utils/tap-area';
import { useDirection } from '../DirectionProvider';
import { useFieldControl } from '../Field';

/* ───── RadioGroup ───── */

export type RadioGroupProps = Omit<RadixRadio.RadioGroupProps, 'asChild'>;

/**
 * Container for radio items. Wires up roving focus + arrow-key navigation.
 * Inside a `Field` given `group`, it is named by the field's label and
 * described by its hint and error.
 *
 *   <RadioGroup value={v} onValueChange={setV}>
 *     <Radio value="team" label="Everyone on team" />
 *     <Radio value="admins" label="Admins only" />
 *   </RadioGroup>
 */
export const RadioGroup = forwardRef<HTMLDivElement, RadioGroupProps>(function RadioGroup(
  {
    className,
    id,
    dir,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...props
  },
  ref,
) {
  const direction = useDirection(dir);
  const { controlProps } = useFieldControl(
    {
      id,
      'aria-describedby': ariaDescribedBy,
      'aria-invalid': ariaInvalid,
      'aria-required': ariaRequired,
      'aria-label': ariaLabel,
      'aria-labelledby': ariaLabelledBy,
    },
    'group',
  );
  return (
    <RadixRadio.Root
      ref={ref}
      className={cn('flex flex-col gap-2', className)}
      {...props}
      {...controlProps}
      dir={direction}
    />
  );
});

RadioGroup.displayName = 'RadioGroup';

/* ───── Radio ───── */

export interface RadioProps extends Omit<RadixRadio.RadioGroupItemProps, 'asChild' | 'children'> {
  /** Optional inline label. */
  label?: ReactNode;
}

export const Radio = forwardRef<HTMLButtonElement, RadioProps>(function Radio(
  { label, className, id: idProp, ...props },
  ref,
) {
  const reactId = useId();
  const id = idProp ?? `radio-${reactId}`;

  return (
    <span
      className={cn(
        'inline-flex min-h-[var(--check-min-h)] items-center gap-[var(--check-gap)] select-none',
        // Radix shifts the native input it renders in a form by its own width, to
        // pull it back over the button before it. In this flex box the input starts at
        // the start edge already, and the shift would put it outside the box.
        '[&>input]:transform-none!',
        props.disabled && 'cursor-not-allowed opacity-40',
        className,
      )}
    >
      <RadixRadio.Item
        ref={ref}
        id={id}
        className={cn(
          'relative grid h-[var(--check-size)] w-[var(--check-size)] place-items-center rounded-full',
          TOGGLE_TAP_AREA,
          'bg-panel border-border-strong border-[length:var(--check-border)]',
          'data-[state=checked]:border-primary',
          'transition-[border-color] duration-(--duration-micro)',
          'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
        )}
        {...props}
      >
        <RadixRadio.Indicator className="bg-primary block h-[var(--radio-dot)] w-[var(--radio-dot)] rounded-full" />
      </RadixRadio.Item>
      {label && (
        <label htmlFor={id} className="cursor-pointer text-[length:var(--control-label-text)]">
          {label}
        </label>
      )}
    </span>
  );
});

Radio.displayName = 'Radio';

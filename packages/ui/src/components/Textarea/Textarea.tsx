'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type TextareaHTMLAttributes } from 'react';

import { cn } from '../../utils/cn';
import { useFieldControl } from '../Field';

const textareaStyles = cva(
  [
    'w-full font-sans text-text bg-panel rounded-md p-[10px]',
    'border outline-none transition-[border-color,box-shadow] duration-(--duration-micro)',
    'placeholder:text-text-dim resize-y',
    'focus-visible:ring-[3px]',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-panel-2',
  ],
  {
    variants: {
      tone: {
        default: 'border-border focus-visible:border-focus-ring focus-visible:ring-accent-dim',
        err: 'border-err focus-visible:border-err focus-visible:ring-err/30',
      },
    },
    defaultVariants: { tone: 'default' },
  },
);

export interface TextareaProps
  extends TextareaHTMLAttributes<HTMLTextAreaElement>, VariantProps<typeof textareaStyles> {
  /**
   * Error tone shortcut. Sets `aria-invalid` and the error border.
   * `aria-invalid` alone, set by the caller or by a `Field` with an error, also
   * shows the error border.
   */
  error?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    tone,
    error,
    rows = 4,
    className,
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...props
  },
  ref,
) {
  const { controlProps, invalid } = useFieldControl({
    id,
    'aria-describedby': ariaDescribedBy,
    'aria-invalid': ariaInvalid,
    'aria-required': ariaRequired,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  });
  return (
    <textarea
      ref={ref}
      rows={rows}
      className={cn(textareaStyles({ tone: error || invalid ? 'err' : tone }), className)}
      {...props}
      {...controlProps}
      // After the spreads, so nothing spread can wipe what `error` sets.
      aria-invalid={error ? true : controlProps['aria-invalid']}
    />
  );
});

Textarea.displayName = 'Textarea';

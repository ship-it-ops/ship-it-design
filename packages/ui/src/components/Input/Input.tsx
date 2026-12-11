'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

const inputWrapperStyles = cva(
  [
    'flex items-center gap-[6px] font-sans transition-[border-color,box-shadow] duration-(--duration-micro)',
    'border focus-within:ring-[3px]',
    'has-[:disabled]:opacity-50 has-[:disabled]:bg-panel-2',
  ],
  {
    variants: {
      size: {
        sm: 'h-[var(--field-h-sm)] px-[var(--field-px-sm)] text-[length:var(--field-text-sm)] rounded-[var(--field-radius)]',
        md: 'h-[var(--field-h-md)] px-[var(--field-px-md)] text-[length:var(--field-text-md)] rounded-[var(--field-radius)]',
        lg: 'h-[var(--field-h-lg)] px-[var(--field-px-lg)] text-[length:var(--field-text-lg)] rounded-[var(--field-radius)]',
      },
      tone: {
        default:
          'bg-panel border-border focus-within:border-focus-ring focus-within:ring-accent-dim',
        err: 'bg-panel border-err focus-within:border-err focus-within:ring-err/30',
      },
      density: {
        comfortable: '',
        touch: '',
      },
    },
    defaultVariants: { size: 'md', tone: 'default' },
  },
);

export interface InputProps
  extends
    Omit<InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputWrapperStyles> {
  /** Element rendered to the left of the input (an `IconGlyph`, `@`, etc.). */
  icon?: ReactNode;
  /** Element rendered to the right (a unit suffix, kbd hint, clear button). */
  trailing?: ReactNode;
  /** When true, swaps the wrapper border to error tone (independent of `aria-invalid`). */
  error?: boolean;
  /** Pixel width override; otherwise the wrapper grows to fill its container. */
  width?: number | string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { size, tone, density, icon, trailing, error, width, className, style, disabled, ...props },
  ref,
) {
  const computedTone = error ? 'err' : tone;
  return (
    <div
      className={cn(inputWrapperStyles({ size, tone: computedTone, density }), className)}
      style={{ width, ...style }}
      data-density={density ?? undefined}
    >
      {icon && <span className="text-text-dim leading-none">{icon}</span>}
      <input
        ref={ref}
        disabled={disabled}
        aria-invalid={error || undefined}
        className={cn(
          'text-text min-w-0 flex-1 border-none bg-transparent font-sans outline-none',
          'placeholder:text-text-dim',
          'disabled:cursor-not-allowed',
        )}
        {...props}
      />
      {trailing && <span className="text-text-dim text-caption">{trailing}</span>}
    </div>
  );
});

Input.displayName = 'Input';

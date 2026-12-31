'use client';

import { cva, type VariantProps } from 'class-variance-authority';
import { forwardRef, type InputHTMLAttributes, type MouseEvent, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { clickStartedOnInteractive } from '../../utils/interactive-target';
import { useFieldControl } from '../Field';

const inputWrapperStyles = cva(
  [
    'flex items-center gap-[6px] font-sans transition-[border-color,box-shadow] duration-(--duration-micro)',
    'border focus-within:ring-[3px] focus-within:outline-hidden',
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
  /**
   * Element rendered to the left of the input (an `IconGlyph`, `@`, etc.). An
   * `IconGlyph` without a `label` is hidden from screen readers. Text is not:
   * wrap a decorative character in `<span aria-hidden>`.
   */
  icon?: ReactNode;
  /** Element rendered to the right (a unit suffix, kbd hint, clear button). */
  trailing?: ReactNode;
  /**
   * When true, sets `aria-invalid` and swaps the wrapper border to the error
   * tone. `aria-invalid` alone, set by the caller or by a `Field` with an
   * error, also shows the error tone.
   */
  error?: boolean;
  /** Pixel width override; otherwise the wrapper grows to fill its container. */
  width?: number | string;
  /** Classes for the `<input>` itself, such as `font-mono`; `className` does not reach it. */
  inputClassName?: string;
}

/**
 * Moves focus to the input when a press lands on the rest of its box: the
 * padding, the border or an icon. A press on the input itself, or on another
 * control in the box, is left alone. For the box's `onMouseDown`.
 */
export function focusInputOnBoxPress(event: MouseEvent<HTMLElement>) {
  if (event.button !== 0) return;
  const box = event.currentTarget;
  const input = box.querySelector('input');
  if (!input || input.matches(':disabled') || event.target === input) return;
  if (clickStartedOnInteractive(event, box, input)) return;
  // The default would blur an input that already has focus.
  event.preventDefault();
  input.focus();
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  {
    size,
    tone,
    density,
    icon,
    trailing,
    error,
    width,
    className,
    inputClassName,
    style,
    disabled,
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
  const computedTone = error || invalid ? 'err' : tone;
  return (
    // Keyboard and assistive-technology users reach the input itself; the box
    // only passes a pointer press elsewhere in it to the input.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div
      className={cn(inputWrapperStyles({ size, tone: computedTone, density }), className)}
      style={{ width, ...style }}
      data-density={density ?? undefined}
      data-interactive=""
      onMouseDown={focusInputOnBoxPress}
    >
      {icon && <span className="text-text-dim leading-none">{icon}</span>}
      <input
        ref={ref}
        disabled={disabled}
        className={cn(
          'text-text min-w-0 flex-1 self-stretch border-none bg-transparent font-sans outline-none forced-colors:!outline-none',
          'placeholder:text-text-dim',
          'disabled:cursor-not-allowed',
          inputClassName,
        )}
        {...props}
        {...controlProps}
        // After the spreads, so nothing spread can wipe what `error` sets.
        aria-invalid={error ? true : controlProps['aria-invalid']}
      />
      {trailing && <span className="text-text-dim text-caption">{trailing}</span>}
    </div>
  );
});

Input.displayName = 'Input';

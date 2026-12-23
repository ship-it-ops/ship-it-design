'use client';

import { forwardRef, type HTMLAttributes } from 'react';

import { cn } from '../../utils/cn';

/** Spinner — circular loading indicator. Three sizes. */

const sizes = {
  sm: { box: 'h-3 w-3', border: 'border-[2px]' },
  md: { box: 'h-4 w-4', border: 'border-[2px]' },
  lg: { box: 'h-5 w-5', border: 'border-[2px]' },
} as const;

export interface SpinnerProps extends HTMLAttributes<HTMLSpanElement> {
  size?: keyof typeof sizes;
  /** Accessible label. Defaults to `Loading`. Not rendered when `decorative` is true. */
  label?: string;
  /**
   * Hide the spinner from assistive technology. When true the root has no
   * `role`, no `aria-label` and `aria-hidden="true"`. Use it when the spinner
   * sits inside something that already says it is loading (a status region, a
   * busy button), so the loading state is not announced twice. Default `false`:
   * the spinner is its own `role="status"` region named by `label`.
   */
  decorative?: boolean;
}

export const Spinner = forwardRef<HTMLSpanElement, SpinnerProps>(function Spinner(
  { size = 'md', label = 'Loading', decorative = false, className, ...props },
  ref,
) {
  const s = sizes[size];
  const a11y = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'status', 'aria-label': label };
  return (
    <span ref={ref} {...a11y} className={cn('inline-block', className)} {...props}>
      <span
        aria-hidden
        className={cn(
          'border-panel-2 border-t-accent block animate-[ship-spin_0.7s_linear_infinite] rounded-full',
          s.box,
          s.border,
        )}
      />
    </span>
  );
});

Spinner.displayName = 'Spinner';

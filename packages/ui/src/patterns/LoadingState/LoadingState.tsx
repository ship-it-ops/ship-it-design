'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { useDefaultLabels } from '../../components/LabelsProvider/LabelsProvider';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { cn } from '../../utils/cn';
import { Spinner } from '../Spinner';

/**
 * LoadingState — what a region shows while its data is on the way: a spinner
 * and a label, announced as one status region. `layout="block"` centres it in
 * whatever area it is given; `layout="inline"` sits it beside text or in a cell.
 * The spinner is decorative, so the loading state is announced once, by the
 * label.
 */

const labelSizes = {
  sm: 'text-caption',
  md: 'text-body-sm',
  lg: 'text-body',
} as const;

const layouts = {
  block: 'flex flex-col items-center justify-center gap-3 p-6 text-center',
  inline: 'inline-flex items-center gap-2',
} as const;

export interface LoadingStateProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * What is loading, in words. Defaults to the `loading` word of the nearest
   * `LabelsProvider`, else `'Reading your world.'`.
   */
  label?: ReactNode;
  /**
   * Hide the label from view. It is kept for assistive technology, in a
   * `VisuallyHidden`, so the status region still says what is loading.
   */
  hideLabel?: boolean;
  /**
   * Size of the spinner and the label. `sm` pairs with a `text-caption` label,
   * `md` with `text-body-sm` and `lg` with `text-body`. Default `'md'`.
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * `'block'` (default) stacks the spinner over the label and centres both in
   * the area it is given. `'inline'` puts them in a row, for use beside text or
   * in a table cell. The root is a `div` in both layouts, so put an inline one
   * in a row beside the text (a flex row, as the docs example does), not inside
   * a `<p>` or a `<span>`.
   */
  layout?: 'block' | 'inline';
  /**
   * Stay invisible for the first 400ms, then fade in, so a fetch that returns
   * at once does not flash a spinner. Only the appearance is delayed: the
   * status region is in the document from the start, so its announcement is
   * not delayed.
   */
  delayed?: boolean;
  /**
   * Whether the root is a `role="status"` region. Default `true`. A status
   * region that is inserted with its text already in it is not announced by
   * every screen reader, so a component that needs the announcement to be
   * reliable keeps its own status region mounted, changes its text, and passes
   * `announce={false}` here so the loading state is not a second region.
   */
  announce?: boolean;
}

export const LoadingState = forwardRef<HTMLDivElement, LoadingStateProps>(function LoadingState(
  {
    label,
    hideLabel = false,
    size = 'md',
    layout = 'block',
    delayed = false,
    announce = true,
    className,
    ...props
  },
  ref,
) {
  const labels = useDefaultLabels();
  const text = label === undefined ? labels.loading : label;
  return (
    <div
      ref={ref}
      role={announce ? 'status' : undefined}
      className={cn(
        layouts[layout],
        // The fade's duration reads the motion token, so it is instant for a
        // user who asked for reduced motion. The 400ms delay is a literal on
        // purpose: a delay is not motion, and it must still apply for that user.
        delayed && 'animate-[ship-fade-in_var(--duration-step)_ease-out_400ms_both]',
        className,
      )}
      {...props}
    >
      <Spinner decorative size={size} />
      {hideLabel ? (
        <VisuallyHidden>{text}</VisuallyHidden>
      ) : (
        <span className={cn('text-text-muted', labelSizes[size])}>{text}</span>
      )}
    </div>
  );
});

LoadingState.displayName = 'LoadingState';

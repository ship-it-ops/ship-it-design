'use client';

import { forwardRef, type HTMLAttributes, type ReactNode, type Ref } from 'react';

import { Button } from '../../components/Button';
import { cn } from '../../utils/cn';

/**
 * FilterBar — the row of filters above a list or a table: a search field, a few
 * selects, a Reset button, controls at the far end of the row, and a line
 * about the results under it.
 *
 * It lays the controls out and labels them; the page owns the filter values.
 * The root is a `search` landmark named by `label`, so a screen-reader user can
 * jump to it. The row wraps on a narrow screen and caps every control at the
 * bar's width.
 *
 * The bar sets no sizes on its children. Give a `SearchInput` a `width`, and
 * `shortcut=""` unless the page really binds the key its hint shows.
 */

export interface FilterBarProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onReset'> {
  /** Accessible name of the bar, a `search` landmark. Default `'Filters'`. */
  label?: string;
  /**
   * Controls pushed to the far end of the row, such as a view switch or a
   * columns menu.
   */
  actions?: ReactNode;
  /**
   * Called when the Reset button is pressed. The button is shown only when this
   * is given, and stays in the page for as long as it is.
   */
  onReset?: () => void;
  /** Label of the Reset button. Default `'Reset'`. */
  resetLabel?: ReactNode;
  /**
   * A ref to the Reset button, for a page that moves focus to it, for example
   * after the last active-filter tag is removed.
   */
  resetRef?: Ref<HTMLButtonElement>;
  /**
   * How many filters are set. At `0` the Reset button is `aria-disabled` and a
   * click on it does nothing, but it keeps its focus, so pressing it does not
   * drop the keyboard user's focus to the page. Left out, the button can
   * always act.
   */
  activeCount?: number;
  /**
   * A short line about the results, such as "24 results", shown under the row.
   * It is a polite status region, so a screen reader reads it when it changes.
   * Pass it from the first render, an empty string before there is a count, so
   * the region is in the page before its text changes. A count that changes on
   * every keystroke is announced on every keystroke, so debounce the search.
   */
  status?: ReactNode;
  /** The filter controls. */
  children?: ReactNode;
}

export const FilterBar = forwardRef<HTMLDivElement, FilterBarProps>(function FilterBar(
  {
    label = 'Filters',
    actions,
    onReset,
    resetLabel = 'Reset',
    resetRef,
    activeCount,
    status,
    className,
    children,
    ...props
  },
  ref,
) {
  const resetInert = activeCount === 0;
  return (
    <div ref={ref} role="search" aria-label={label} className={cn(className)} {...props}>
      <div className="flex flex-wrap items-end gap-3 [&>*]:max-w-full [&>*]:min-w-0">
        {children}
        {onReset && (
          <Button
            ref={resetRef}
            variant="ghost"
            size="sm"
            // Not `disabled`: pressing Reset brings the count to 0 while the
            // button has focus, and a natively disabled button drops that focus.
            aria-disabled={resetInert || undefined}
            onClick={() => {
              if (!resetInert) onReset();
            }}
            // Dims the label, not the whole button: the button keeps its focus
            // while it cannot act, and an opacity would dim the focus ring too.
            className="aria-disabled:text-text-dim aria-disabled:cursor-not-allowed"
          >
            {resetLabel}
          </Button>
        )}
        {actions != null && <div className="ms-auto flex items-center gap-2">{actions}</div>}
      </div>
      {status !== undefined && (
        <div role="status" className="text-text-muted text-body-sm mt-2">
          {status}
        </div>
      )}
    </div>
  );
});

FilterBar.displayName = 'FilterBar';

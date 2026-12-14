'use client';

import { forwardRef, type ReactNode } from 'react';

import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Popover, PopoverContent, PopoverTrigger } from '../../components/Popover';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { cn } from '../../utils/cn';

/**
 * MoreFilters — the filters a page uses less often, behind one button in a
 * `FilterBar`. The button shows `label` and, when `count` is above zero, a
 * badge with the number; a screen reader hears the number as words, "More
 * filters, 2 active". The button opens a popover, a dialog named by `label`
 * that fits the space around it and scrolls inside itself.
 *
 * The content is removed while the popover is closed, so a filter inside it
 * must be controlled, its value held by the page, or it resets every time the
 * popover closes.
 *
 * The content is rendered at the end of `body`, so it takes the document's
 * density and theme, not those of a region around the bar.
 *
 * A `Combobox` inside it has its list cut off, because that list is not
 * portalled and the content scrolls. Put a combobox in the bar itself; a
 * `Select` or a `DatePicker` works here.
 */

export interface MoreFiltersProps {
  /**
   * The button's text and the popover's accessible name. Default
   * `'More filters'`.
   */
  label?: string;
  /**
   * How many of the filters inside are set. Above zero, the button shows the
   * number in a badge, and its name ends with `countLabel(count)`.
   */
  count?: number;
  /**
   * The words a screen reader hears for the count, after the label and a
   * comma. Default `` (n) => `${n} active` ``.
   */
  countLabel?: (count: number) => string;
  /** Whether the popover is open, for a caller that holds its open state. */
  open?: boolean;
  /** Whether the popover is open on the first render, when `open` is not given. */
  defaultOpen?: boolean;
  /** Called when the popover opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** How the popover lines up with the button. Default `'start'`. */
  align?: 'start' | 'center' | 'end';
  /** Class names for the popover content, merged with its own. */
  className?: string;
  /**
   * The filters. They are removed while the popover is closed, so give each a
   * value held by the page.
   */
  children?: ReactNode;
}

const defaultCountLabel = (n: number) => `${n} active`;

export const MoreFilters = forwardRef<HTMLButtonElement, MoreFiltersProps>(function MoreFilters(
  {
    label = 'More filters',
    count,
    countLabel = defaultCountLabel,
    open,
    defaultOpen,
    onOpenChange,
    align = 'start',
    className,
    children,
  },
  ref,
) {
  const showCount = count !== undefined && count > 0;
  return (
    <Popover open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button ref={ref} variant="secondary" size="sm">
          {label}
          {showCount && (
            <>
              {/* Not in `trailing`: Button's trailing span is not hidden from
                  assistive technology, so the number would be read twice. */}
              <Badge size="sm" variant="accent" aria-hidden="true">
                {count}
              </Badge>
              <VisuallyHidden>, {countLabel(count)}</VisuallyHidden>
            </>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent
        align={align}
        aria-label={label}
        className={cn('w-[min(20rem,var(--radix-popover-content-available-width))] p-0', className)}
      >
        {/* The scrolling element has its own padding, so a focus ring on a
            control at its edge is not clipped. Its height cap leaves room for
            the content's 1px border at the top and the bottom. */}
        <div className="flex max-h-[calc(var(--radix-popover-content-available-height)-2px)] flex-col gap-3 overflow-y-auto p-3">
          {children}
        </div>
      </PopoverContent>
    </Popover>
  );
});

MoreFilters.displayName = 'MoreFilters';

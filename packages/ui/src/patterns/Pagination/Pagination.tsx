'use client';

import { forwardRef, type HTMLAttributes } from 'react';

import { IconButton } from '../../components/Button/IconButton';
import { cn } from '../../utils/cn';

/**
 * Pagination — page selector for paginated lists/tables. Renders prev/next
 * arrows plus a compact range of numbered pages. Use `siblings` to control how
 * many pages flank the current page; ellipses are inserted automatically.
 */

export interface PaginationProps extends Omit<HTMLAttributes<HTMLElement>, 'onChange'> {
  /** Currently selected page (1-indexed). */
  page: number;
  /** Total number of pages. */
  total: number;
  /** Called with the new page when the user clicks a page or arrow. */
  onPageChange: (page: number) => void;
  /** How many sibling pages to show on each side of the current page. Default 1. */
  siblings?: number;
}

type PageItem = number | 'start-ellipsis' | 'end-ellipsis';

function buildRange(page: number, total: number, siblings: number): PageItem[] {
  if (total <= 0) return [];
  const items: PageItem[] = [];
  const left = Math.max(2, page - siblings);
  const right = Math.min(total - 1, page + siblings);

  items.push(1);
  if (left > 2) items.push('start-ellipsis');
  for (let i = left; i <= right; i++) items.push(i);
  if (right < total - 1) items.push('end-ellipsis');
  if (total > 1) items.push(total);
  return items;
}

export const Pagination = forwardRef<HTMLElement, PaginationProps>(function Pagination(
  { page, total, onPageChange, siblings = 1, className, ...props },
  ref,
) {
  const items = buildRange(page, total, siblings);

  return (
    <nav
      ref={ref}
      aria-label="Pagination"
      className={cn('inline-flex items-center gap-1', className)}
      {...props}
    >
      <IconButton
        size="sm"
        variant="ghost"
        icon="‹"
        aria-label="Previous page"
        disabled={page <= 1}
        onClick={() => onPageChange(Math.max(1, page - 1))}
      />
      <ol className="m-0 flex list-none items-center gap-1 p-0">
        {items.map((item, i) => {
          if (item === 'start-ellipsis' || item === 'end-ellipsis') {
            return (
              <li
                key={`ellipsis-${i}`}
                aria-hidden
                className="text-text-dim text-body-sm grid h-[var(--control-h-sm)] min-w-[var(--control-h-sm)] place-items-center px-2 font-mono"
              >
                …
              </li>
            );
          }
          const isActive = item === page;
          return (
            <li key={item}>
              <button
                type="button"
                aria-label={`Go to page ${item}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onPageChange(item)}
                className={cn(
                  'text-body-sm h-[var(--control-h-sm)] min-w-[var(--control-h-sm)] rounded-sm px-2 font-mono outline-none',
                  'cursor-pointer transition-colors duration-(--duration-micro)',
                  'focus-visible:ring-focus-ring focus-visible:ring-[3px]',
                  isActive
                    ? 'bg-accent-dim text-accent-text border-accent border'
                    : 'text-text-muted hover:bg-panel-2 hover:text-text border border-transparent',
                )}
              >
                {item}
              </button>
            </li>
          );
        })}
      </ol>
      <IconButton
        size="sm"
        variant="ghost"
        icon="›"
        aria-label="Next page"
        disabled={page >= total}
        onClick={() => onPageChange(Math.min(total, page + 1))}
      />
    </nav>
  );
});

Pagination.displayName = 'Pagination';

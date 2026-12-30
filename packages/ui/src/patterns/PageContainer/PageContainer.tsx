'use client';

import { forwardRef, type HTMLAttributes } from 'react';

import { cn } from '../../utils/cn';

/**
 * PageContainer — the column an application page's content sits in. It
 * centres its children or lines them up with the start edge, caps their width
 * and pads them from the edges of the screen, and stacks them with a 24px gap.
 *
 * It renders a plain `div` and no landmark: the application's shell owns the
 * `<main>` element, and a PageContainer goes inside it. It is named
 * `PageContainer` rather than `Page` because a Next.js route file already
 * declares a function called `Page`.
 */

const widthClasses = {
  narrow: 'max-w-[45rem]',
  default: 'max-w-[67.5rem]',
  wide: 'max-w-[90rem]',
  full: '',
} as const;

const alignClasses = {
  center: 'mx-auto',
  start: 'me-auto',
} as const;

export interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  /**
   * The widest the column grows. Default `'default'`. `narrow` is 720px, the
   * reading width for a form or a document; `default` is 1080px, the width
   * for a page of data; `wide` is 1440px; `full` sets no cap.
   */
  width?: 'narrow' | 'default' | 'wide' | 'full';
  /**
   * Where a column narrower than its parent sits. `'center'` (default) centres
   * it; `'start'` puts it at the start edge, so a capped page lines up with a
   * `width="full"` one.
   */
  align?: 'center' | 'start';
  /**
   * Pads the column from the edges of the screen. Default `true`: 24px above
   * and below, and 16px at the sides on a narrow screen and 24px otherwise.
   * Pass `false` when the parent already pads the page.
   */
  padded?: boolean;
}

export const PageContainer = forwardRef<HTMLDivElement, PageContainerProps>(function PageContainer(
  { width = 'default', align = 'center', padded = true, className, ...props },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        alignClasses[align],
        'flex w-full min-w-0 flex-col gap-[24px]',
        widthClasses[width],
        padded && 'px-4 py-[24px] sm:px-[24px]',
        className,
      )}
      {...props}
    />
  );
});

PageContainer.displayName = 'PageContainer';

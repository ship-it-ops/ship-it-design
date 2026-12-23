'use client';

import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { Heading, type HeadingLevel } from '../../utils/Heading';

/**
 * PageHeader — the top of an application page: the page's title, with an
 * optional back link, breadcrumbs, eyebrow, description, meta row, actions and
 * content below (tabs or filters). Each part renders only when it is given.
 *
 * The actions sit beside the title when the row has room and wrap under it
 * when it does not, with no media query: the title block grows from a 20rem
 * base and the actions do not shrink. Several actions on a narrow page wrap
 * among themselves rather than overflow.
 *
 * The root is a `div`, not a `<header>`. A `<header>` that is not inside a
 * `<main>` or a section is a `banner` landmark, and a page already has one in
 * its top bar.
 */

const sizeClasses = {
  sm: 'text-h4',
  md: 'text-h3',
  lg: 'text-h2',
} as const;

export interface PageHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** The page's title. */
  title: ReactNode;
  /**
   * Heading level for the title. Default `'h1'`: a page has one main heading
   * and this is normally it. Pass another level when the header sits inside a
   * section that already has its own heading above it.
   */
  titleAs?: HeadingLevel;
  /**
   * Size of the title. Default `'md'`. `sm` is the `h4` type step (18px), `md`
   * the `h3` step (22px) and `lg` the `h2` step (28px). It does not change the
   * heading level; `titleAs` does.
   */
  size?: 'sm' | 'md' | 'lg';
  /** A short line above the title, such as the kind of thing the page shows. */
  eyebrow?: ReactNode;
  /** A sentence or two under the title saying what the page is for. */
  description?: ReactNode;
  /** The trail to this page, rendered above the title. Normally a `Breadcrumbs`. */
  breadcrumbs?: ReactNode;
  /**
   * A link back to the list this page belongs to, rendered first. It is called
   * `backLink` because `Topbar` has a `back` prop with a different type.
   */
  backLink?: ReactNode;
  /**
   * Buttons for the page, beside the title when the row has room and under it
   * when it does not.
   */
  actions?: ReactNode;
  /**
   * A row of small secondary information under the description, such as
   * badges or a date.
   */
  meta?: ReactNode;
  /**
   * Draws a line under the header. Default `false`.
   * @default false
   */
  divider?: boolean;
  /** Rendered last, at full width, for tabs or filters. */
  children?: ReactNode;
}

export const PageHeader = forwardRef<HTMLDivElement, PageHeaderProps>(function PageHeader(
  {
    title,
    titleAs = 'h1',
    size = 'md',
    eyebrow,
    description,
    breadcrumbs,
    backLink,
    actions,
    meta,
    divider,
    className,
    children,
    ...props
  },
  ref,
) {
  return (
    <div
      ref={ref}
      className={cn(
        'flex min-w-0 flex-col gap-3',
        divider && 'border-border border-b pb-4',
        className,
      )}
      {...props}
    >
      {backLink && <div>{backLink}</div>}
      {breadcrumbs && <div>{breadcrumbs}</div>}
      <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
        <div className="flex min-w-0 grow basis-[20rem] flex-col gap-1">
          {eyebrow && <div className="text-text-muted text-caption">{eyebrow}</div>}
          <Heading as={titleAs} className={cn('text-text m-0 font-medium', sizeClasses[size])}>
            {title}
          </Heading>
          {description && <div className="text-text-muted text-body">{description}</div>}
          {meta && (
            <div className="text-text-muted text-body-sm flex flex-wrap items-center gap-2">
              {meta}
            </div>
          )}
        </div>
        {actions && (
          <div className="flex max-w-full shrink-0 flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
      {children && <div>{children}</div>}
    </div>
  );
});

PageHeader.displayName = 'PageHeader';

'use client';

import { Anchor, DateTime, cn } from '@ship-it-ui/ui';
import { forwardRef, type HTMLAttributes, type ReactNode } from 'react';

/**
 * NotifRow — single row in the mobile Inbox / notification list. Shows an
 * unread dot (tone-colored), a tight title + body block, and a relative time
 * at the end of the title row (the right in a left-to-right page). Pair with
 * `isFirst` / `isLast` props from a parent list wrapper to round the corners
 * of the group like an iOS grouped list.
 *
 * No desktop sibling — desktop uses the standard `Notifications` flyout
 * inside CommandPalette. This composite is mobile-only and lives under
 * `packages/shipit/src/notifications/`.
 */

export type NotifTone = 'ok' | 'warn' | 'err' | 'neutral';

export interface NotifRowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** Bold first-line summary. */
  title: ReactNode;
  /** One-line body underneath. Truncates to a single line for now. */
  body?: ReactNode;
  /** Relative time string at the end of the title row (e.g. `9:32`, `Mon`). */
  time?: ReactNode;
  /**
   * Machine-readable ISO 8601 string or `Date` for the notification's
   * timestamp. When set, the visible `time` is wrapped in
   * `<time dateTime="…">` so the row is crawlable / AI-readable.
   */
  dateTime?: string | Date;
  /** Coloring of the unread dot. */
  tone?: NotifTone;
  /** When true, render the unread dot. */
  unread?: boolean;
  /** Round the top corners — set when this is the first row in a group. */
  isFirst?: boolean;
  /** Round the bottom corners — set when this is the last row in a group. */
  isLast?: boolean;
  /**
   * Navigate when the row is tapped. Renders the row as an `<a>` and wins
   * over `onClick` for the render shape — but any `onClick` you pass is
   * still forwarded onto the anchor, which is the right place for
   * analytics callbacks (the link still navigates).
   */
  href?: string;
}

const toneClass: Record<NotifTone, string> = {
  ok: 'bg-ok',
  warn: 'bg-warn',
  err: 'bg-err',
  neutral: 'bg-accent-text',
};

export const NotifRow = forwardRef<HTMLDivElement, NotifRowProps>(function NotifRow(
  {
    title,
    body,
    time,
    dateTime,
    tone = 'neutral',
    unread,
    isFirst,
    isLast,
    href,
    className,
    onClick,
    ...props
  },
  ref,
) {
  // Padding/border arrangement mirrors the iOS grouped list aesthetic from the
  // Mobile Library: every row has full-width borders, the first/last rows
  // round their leading/trailing corners so the group reads as a single card.
  const content = (
    <>
      <div className="pt-1" aria-hidden>
        <div
          className={cn('h-2 w-2 rounded-full', unread ? toneClass[tone] : 'bg-border-strong')}
        />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-2">
          <div className="text-title-sm truncate font-medium tracking-tight">{title}</div>
          {time != null &&
            (dateTime !== undefined ? (
              <DateTime
                iso={dateTime}
                className="text-text-muted text-mono shrink-0 font-mono whitespace-nowrap"
              >
                {time}
              </DateTime>
            ) : (
              <span className="text-text-muted text-mono shrink-0 font-mono whitespace-nowrap">
                {time}
              </span>
            ))}
        </div>
        {body && <div className="text-text-muted text-body mt-[3px] leading-tight">{body}</div>}
      </div>
    </>
  );

  const baseClass = cn(
    'flex gap-3 p-[14px] bg-panel border-border border-x',
    isFirst ? 'border-t rounded-t-m-card' : '',
    'border-b',
    isLast ? 'rounded-b-m-card' : '',
    href || onClick ? 'cursor-pointer hover:bg-panel-2' : '',
    className,
  );

  if (href) {
    return (
      <Anchor
        // Same cast pattern as the `<button>` branch below: `forwardRef` types
        // this component for `HTMLDivElement` (the default-render case), but
        // when we swap to `<a>` the ref slot expects `HTMLAnchorElement`. The
        // `{...props}` spread carries forwarded HTML attributes — `id`,
        // `data-*`, `aria-*`, `onFocus`, etc. — that consumers pass to the
        // polymorphic root. `onClick` is forwarded explicitly because it was
        // destructured out of `props` above; this is the analytics-on-link
        // pattern (`href` navigates, `onClick` tracks).
        ref={ref as unknown as React.Ref<HTMLAnchorElement>}
        href={href}
        onClick={onClick as unknown as React.MouseEventHandler<HTMLAnchorElement>}
        className={cn(
          baseClass,
          'text-text focus-visible:ring-focus-ring no-underline outline-none focus-visible:ring-[3px]',
        )}
        {...(props as React.HTMLAttributes<HTMLAnchorElement>)}
      >
        {content}
      </Anchor>
    );
  }

  // When the row is tappable but not a link, render as a <button> so keyboard
  // (Enter/Space) activation comes for free — otherwise a non-link, non-button
  // <div onClick> trips axe's `click-events-have-key-events` rule.
  if (onClick) {
    return (
      <button
        type="button"
        // `forwardRef` types this component for `HTMLDivElement` (the default
        // rendering); when we swap to `<button>` for the tappable variant the
        // ref slot expects `HTMLButtonElement`. Cast through `unknown` because
        // these two element types don't overlap. `{...props}` carries
        // forwarded HTML attributes — `id`, `data-*`, `aria-*`, etc.
        ref={ref as unknown as React.Ref<HTMLButtonElement>}
        onClick={onClick as unknown as React.MouseEventHandler<HTMLButtonElement>}
        className={cn(
          baseClass,
          'focus-visible:ring-focus-ring text-start outline-none focus-visible:ring-[3px]',
        )}
        {...(props as React.HTMLAttributes<HTMLButtonElement>)}
      >
        {content}
      </button>
    );
  }

  return (
    <div ref={ref} className={baseClass} {...props}>
      {content}
    </div>
  );
});

NotifRow.displayName = 'NotifRow';

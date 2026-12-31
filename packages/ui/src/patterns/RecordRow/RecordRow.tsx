'use client';

import { forwardRef, type HTMLAttributes, type MouseEventHandler, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { forwardClickToControl } from '../../utils/forward-click';
import type { HeadingLevel } from '../../utils/Heading';
import { RecordTitle, type RecordTitleLines } from '../RecordCard/RecordTitle';

interface RecordRowOwnProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  'title' | 'onClick' | 'children'
> {
  /** The record's name. With `href` or `onClick` it is the record's one control. */
  title: ReactNode;
  /**
   * Heading level the title is rendered in. No default: a row in a list is
   * usually not a section of the page, so its title is a heading only when
   * this is given.
   */
  titleAs?: HeadingLevel;
  /**
   * How many lines the title may take before it is cut off with an ellipsis.
   * Default `1`, which keeps every record the same height. Give `2` or `3` where
   * names must stay readable on a narrow screen, or `'all'` to never cut the
   * title; a long name without spaces then breaks rather than overflow.
   */
  titleLines?: RecordTitleLines;
  /** One line under the title, such as the record's owner or kind. */
  subtitle?: ReactNode;
  /** A leading avatar or icon, before the title. */
  media?: ReactNode;
  /** The record's state, after the title; normally a `Badge`. */
  status?: ReactNode;
  /** Small trailing text, such as a date or an amount. */
  meta?: ReactNode;
  /**
   * Buttons or a menu at the end of the row. They stay separate controls: a
   * click on one does not reach the title's link or button.
   */
  actions?: ReactNode;
  /**
   * Marks this record as the one the user is looking at, such as the one open
   * beside the list: `aria-current` on the title's link (`"page"`) or button
   * (`"true"`), or on the row itself when it has neither, the selected
   * background, and an accent bar at the row's start, so the row is marked by
   * more than colour.
   */
  current?: boolean;
  /**
   * Lets the status, meta and actions drop to another line, the last one first,
   * where the row is too narrow to leave the title a readable width. The
   * actions stay at the end of their line. Without it everything keeps to one
   * line and the title shrinks.
   */
  wrap?: boolean;
}

/** The record's control: a link or a button, never both. Either may be `undefined`. */
type RecordRowControlProps =
  | {
      /**
       * Makes the title a link to this address, rendered through the app's
       * `LinkProvider`; a click elsewhere on the row follows it. `undefined`
       * gives no link, for a record the user may not open.
       */
      href?: string;
      onClick?: never;
    }
  | {
      href?: never;
      /**
       * Makes the title a button that calls this handler; a click elsewhere on
       * the row clicks it. `undefined` gives no button.
       */
      onClick?: MouseEventHandler<HTMLButtonElement>;
    };

export type RecordRowProps = RecordRowOwnProps & RecordRowControlProps;

/**
 * One record (a service, an invoice, a person) as a row in a list: a title
 * with an optional subtitle, leading media, status, trailing meta and actions.
 * The row counterpart of `RecordCard`.
 *
 * The title is the record's one control: a link with `href`, a button with
 * `onClick`, plain text with neither. A plain primary click anywhere else on
 * the row is passed to it, except a click on another control (an action), a
 * click with a modifier key, and one that ended a text selection. Keyboard
 * and assistive-technology users reach the record through the title, and the
 * row draws an inset focus ring while the title has keyboard focus.
 *
 * A row with a control carries `data-interactive` on its root, so a container
 * around it that passes clicks on (a record, a clickable `Card`, a linked
 * `DataTable` row) leaves a click on the row to the row.
 */
export const RecordRow = forwardRef<HTMLDivElement, RecordRowProps>(function RecordRow(
  {
    title,
    titleAs,
    titleLines = 1,
    subtitle,
    media,
    status,
    meta,
    actions,
    current = false,
    wrap = false,
    href,
    onClick,
    className,
    ...props
  },
  ref,
) {
  const hasControl = href !== undefined || onClick !== undefined;

  return (
    // Keyboard and assistive-technology users operate the title's link or
    // button; the root only passes a pointer click elsewhere on the row to it.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div
      ref={ref}
      data-record=""
      // Marks the row as a control of its own for a container around it that
      // passes clicks on: that container leaves a click on this row alone, and
      // this row's own handler never counts its root as a control.
      data-interactive={hasControl ? '' : undefined}
      aria-current={!hasControl && current ? 'true' : undefined}
      onClick={
        hasControl
          ? (event) => forwardClickToControl(event, { control: '[data-record-control]' })
          : undefined
      }
      className={cn(
        'relative flex min-w-0 items-center gap-3 px-3 py-2',
        wrap && 'flex-wrap',
        hasControl && 'cursor-pointer',
        // The title's focus ring is drawn on the root, since the truncated
        // title would clip its own. It is inset, because rows normally sit in
        // a bordered list that hides its overflow and would cut off a ring
        // drawn outside. Only the text block's control counts. The selector
        // sits in `:where()`, which adds no specificity, so a caller's own
        // ring class wins over it. Forced colours remove the ring, a
        // box-shadow, so the same selector also sets `outline-hidden`, which
        // is invisible normally and a system-colour outline in forced colours,
        // offset inward for the same reason the ring is inset.
        hasControl &&
          '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-focus-ring [&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-[3px] [&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:outline-hidden [&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:-outline-offset-2 [&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-inset',
        // A current row is marked by a bar at its start as well as by the
        // tint, which is too faint to tell apart on its own and disappears in
        // forced colours. A pseudo-element draws it, so it neither moves the
        // content nor takes the box-shadow the focus ring needs.
        current
          ? "bg-accent-dim/50 before:bg-accent before:absolute before:inset-y-0 before:start-0 before:w-[3px] before:content-[''] forced-colors:before:bg-[CanvasText]"
          : hasControl && 'hover:bg-panel-2',
        className,
      )}
      {...props}
    >
      {media && <div className="shrink-0">{media}</div>}
      <div data-record-head="" className={wrap ? 'min-w-0 grow basis-[8rem]' : 'min-w-0 flex-1'}>
        <RecordTitle
          title={title}
          titleAs={titleAs}
          href={href}
          onClick={onClick}
          current={current}
          // One typeface with or without a heading level: `Heading` adds the
          // heading family, and `font-sans` replaces it.
          lines={titleLines}
          className="text-body font-sans font-medium"
        />
        {subtitle && <div className="text-text-muted text-body-sm truncate">{subtitle}</div>}
      </div>
      {status && <div className={wrap ? 'max-w-full min-w-0' : 'shrink-0'}>{status}</div>}
      {meta && (
        <div
          className={cn(
            'text-text-dim text-caption shrink-0',
            // Text wider than the whole row wraps inside it, and a long word breaks.
            wrap && 'max-w-full break-words',
          )}
        >
          {meta}
        </div>
      )}
      {actions && (
        <div className={wrap ? 'ms-auto flex max-w-full flex-wrap gap-1' : 'flex shrink-0 gap-1'}>
          {actions}
        </div>
      )}
    </div>
  );
});

RecordRow.displayName = 'RecordRow';

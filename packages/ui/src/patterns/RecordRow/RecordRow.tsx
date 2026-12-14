'use client';

import { forwardRef, type HTMLAttributes, type MouseEventHandler, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { forwardClickToControl } from '../../utils/forward-click';
import type { HeadingLevel } from '../../utils/Heading';
import { RecordTitle } from '../RecordCard/RecordTitle';

interface RecordRowOwnProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onClick'> {
  /** The record's name. With `href` or `onClick` it is the record's one control. */
  title: ReactNode;
  /**
   * Heading level the title is rendered in. No default: a row in a list is
   * usually not a section of the page, so its title is a heading only when
   * this is given.
   */
  titleAs?: HeadingLevel;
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
   * (`"true"`), or on the row itself when it has neither, and the selected
   * background.
   */
  current?: boolean;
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
 */
export const RecordRow = forwardRef<HTMLDivElement, RecordRowProps>(function RecordRow(
  {
    title,
    titleAs,
    subtitle,
    media,
    status,
    meta,
    actions,
    current = false,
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
      aria-current={!hasControl && current ? 'true' : undefined}
      onClick={
        hasControl
          ? (event) =>
              forwardClickToControl(event, {
                control: '[data-record-control]',
                within: '[data-record]',
              })
          : undefined
      }
      className={cn(
        'relative flex min-w-0 items-center gap-3 px-3 py-2',
        hasControl && 'cursor-pointer',
        // The title's focus ring is drawn on the root, since the truncated
        // title would clip its own. It is inset, because rows normally sit in
        // a bordered list that hides its overflow and would cut off a ring
        // drawn outside. Only the text block's control counts. The selector
        // sits in `:where()`, which adds no specificity, so a caller's own
        // ring class wins over it.
        hasControl &&
          '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-focus-ring [&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-[3px] [&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-inset',
        current ? 'bg-accent-dim/50' : hasControl && 'hover:bg-panel-2',
        className,
      )}
      {...props}
    >
      {media && <div className="shrink-0">{media}</div>}
      <div data-record-head="" className="min-w-0 flex-1">
        <RecordTitle
          title={title}
          titleAs={titleAs}
          href={href}
          onClick={onClick}
          current={current}
          className="text-body truncate font-medium"
        />
        {subtitle && <div className="text-text-muted text-body-sm truncate">{subtitle}</div>}
      </div>
      {status && <div className="shrink-0">{status}</div>}
      {meta && <div className="text-text-dim text-caption shrink-0">{meta}</div>}
      {actions && <div className="flex shrink-0 gap-1">{actions}</div>}
    </div>
  );
});

RecordRow.displayName = 'RecordRow';

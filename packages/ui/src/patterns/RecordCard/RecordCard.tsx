'use client';

import type { VariantProps } from 'class-variance-authority';
import { forwardRef, type HTMLAttributes, type MouseEventHandler, type ReactNode } from 'react';

import { cardStyles } from '../../components/Card';
import { cn } from '../../utils/cn';
import { forwardClickToControl } from '../../utils/forward-click';
import type { HeadingLevel } from '../../utils/Heading';

import { RecordTitle, type RecordTitleLines } from './RecordTitle';

export type { RecordTitleLines } from './RecordTitle';

type CardVariantProps = VariantProps<typeof cardStyles>;

interface RecordCardOwnProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title' | 'onClick'> {
  /** The card's surface, as `Card`'s: `default`, `ghost` (no fill) or `elevated` (a shadow). */
  variant?: CardVariantProps['variant'];
  /**
   * Sets `data-density` on the card, so its padding and what is inside it take
   * that density. Without it the card follows the nearest `data-density` scope.
   */
  density?: CardVariantProps['density'];
  /** The record's name. With `href` or `onClick` it is the record's one control. */
  title: ReactNode;
  /**
   * Heading level the title is rendered in. Default `'h3'`: cards in a grid
   * under a page's heading are normally the next level down. Pass another
   * level to fit the page.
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
  /** A leading avatar, icon or image, before the title. */
  media?: ReactNode;
  /** The record's state, after the title; normally a `Badge`. */
  status?: ReactNode;
  /** A short text under the header row. */
  description?: ReactNode;
  /**
   * Buttons or a menu at the end of the header row. They stay separate
   * controls: a click on one does not reach the title's link or button.
   */
  actions?: ReactNode;
  /** A footer under the body, above a divider, such as when the record last changed. */
  footer?: ReactNode;
  /**
   * Marks this record as the one the user is looking at, such as the one open
   * in a detail pane: `aria-current` on the title's link (`"page"`) or button
   * (`"true"`), or on the card itself when it has neither, and an accent border.
   */
  current?: boolean;
  /**
   * Lets the status and actions in the header row drop to another line, the
   * last one first, where the card is too narrow to leave the title a readable
   * width. The actions stay at the end of their line. Without it the header
   * keeps to one line and the title shrinks.
   */
  wrap?: boolean;
  /** The body, for anything else: a `DescriptionList` of facts, a chart. */
  children?: ReactNode;
}

/** The record's control: a link or a button, never both. Either may be `undefined`. */
type RecordCardControlProps =
  | {
      /**
       * Makes the title a link to this address, rendered through the app's
       * `LinkProvider`; a click elsewhere on the card follows it. `undefined`
       * gives no link, for a record the user may not open.
       */
      href?: string;
      onClick?: never;
    }
  | {
      href?: never;
      /**
       * Makes the title a button that calls this handler; a click elsewhere on
       * the card clicks it. `undefined` gives no button.
       */
      onClick?: MouseEventHandler<HTMLButtonElement>;
    };

export type RecordCardProps = RecordCardOwnProps & RecordCardControlProps;

/**
 * One record (a service, an order, a person) as a card: a title with an
 * optional subtitle, leading media, status and actions, then a description, a
 * body and a footer.
 *
 * The title is the record's one control: a link with `href`, a button with
 * `onClick`, plain text with neither. A plain primary click anywhere else on
 * the card is passed to it, except a click on another control (an action, a
 * link in the body), on a record with a control of its own nested in the body,
 * a click with a modifier key, and one that ended a text selection. Keyboard
 * and assistive-technology users reach the record through the title, and the
 * card draws the focus ring while the title has keyboard focus.
 *
 * A card with a control carries `data-interactive` on its root, so a container
 * around it that passes clicks on (another record, a clickable `Card`, a linked
 * `DataTable` row) leaves a click on the card to the card.
 */
export const RecordCard = forwardRef<HTMLDivElement, RecordCardProps>(function RecordCard(
  {
    title,
    titleAs = 'h3',
    titleLines = 1,
    subtitle,
    media,
    status,
    description,
    actions,
    footer,
    current = false,
    wrap = false,
    href,
    onClick,
    variant,
    density,
    className,
    children,
    ...props
  },
  ref,
) {
  const hasControl = href !== undefined || onClick !== undefined;

  return (
    // Keyboard and assistive-technology users operate the title's link or
    // button; the root only passes a pointer click elsewhere on the card to it.
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions
    <div
      ref={ref}
      data-record=""
      // Marks the card as a control of its own for a container around it that
      // passes clicks on: that container leaves a click on this card alone, and
      // this card's own handler never counts its root as a control.
      data-interactive={hasControl ? '' : undefined}
      data-density={density ?? undefined}
      aria-current={!hasControl && current ? 'true' : undefined}
      onClick={
        hasControl
          ? (event) => forwardClickToControl(event, { control: '[data-record-control]' })
          : undefined
      }
      className={cn(
        cardStyles({ variant, interactive: hasControl, density }),
        'relative p-[var(--card-pad)]',
        // The title's focus ring is drawn on the root, since the truncated
        // title would clip its own. Only the header row's control counts, so a
        // record nested in the body does not light up this one. The selector
        // sits in `:where()`, which adds no specificity, so a caller's own
        // ring class wins over it. Forced colours remove the ring, a
        // box-shadow, so the same selector also sets `outline-hidden`, which
        // is invisible normally and a system-colour outline in forced colours.
        hasControl &&
          '[&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-focus-ring [&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:ring-[3px] [&:where(:has(>[data-record-head]_[data-record-control]:focus-visible))]:outline-hidden',
        // The second class keeps the interactive hover border from winning.
        current && 'border-accent hover:border-accent',
        className,
      )}
      {...props}
    >
      <div data-record-head="" className={cn('flex items-start gap-3', wrap && 'flex-wrap')}>
        {media && <div className="shrink-0">{media}</div>}
        <div className={wrap ? 'min-w-0 grow basis-[8rem]' : 'min-w-0 flex-1'}>
          <RecordTitle
            title={title}
            titleAs={titleAs}
            href={href}
            onClick={onClick}
            current={current}
            lines={titleLines}
            className="font-heading text-title-sm font-medium"
          />
          {subtitle && <div className="text-text-muted text-body-sm truncate">{subtitle}</div>}
        </div>
        {status && <div className={wrap ? 'max-w-full min-w-0' : 'shrink-0'}>{status}</div>}
        {actions && (
          <div className={wrap ? 'ms-auto flex max-w-full flex-wrap gap-1' : 'flex shrink-0 gap-1'}>
            {actions}
          </div>
        )}
      </div>
      {description && (
        <div className="text-text-muted text-body-sm mt-[10px] leading-[1.55]">{description}</div>
      )}
      {children && <div className="mt-3">{children}</div>}
      {footer && (
        <div className="border-border text-text-dim text-caption mt-[14px] border-t pt-3">
          {footer}
        </div>
      )}
    </div>
  );
});

RecordCard.displayName = 'RecordCard';

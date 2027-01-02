'use client';

import type { MouseEventHandler, ReactNode } from 'react';

import { Anchor } from '../../components/LinkProvider';
import { cn } from '../../utils/cn';
import { Heading, type HeadingLevel } from '../../utils/Heading';

/**
 * How many lines a record's title may take before it is cut off with an
 * ellipsis; `'all'` never cuts it.
 */
export type RecordTitleLines = 1 | 2 | 3 | 'all';

/**
 * The class that limits the title to its lines. One line truncates; two or
 * three clamp, and a long word without a break point (a service name) breaks
 * rather than overflow.
 */
const LINES_CLASS: Record<RecordTitleLines, string> = {
  1: 'truncate',
  2: 'line-clamp-2 break-words',
  3: 'line-clamp-3 break-words',
  all: 'break-words',
};

export interface RecordTitleProps {
  /** The record's title. */
  title: ReactNode;
  /** Heading level the title is rendered in. Without it, the title sits in a `div`. */
  titleAs?: HeadingLevel;
  /**
   * Makes the title a link to this address, rendered with `Anchor` so an app's
   * `LinkProvider` routes it. Takes precedence over `onClick`.
   */
  href?: string;
  /** Makes the title a button that calls this handler, when there is no `href`. */
  onClick?: MouseEventHandler<HTMLButtonElement>;
  /**
   * Marks the record as the current one: `aria-current="page"` on the link,
   * `aria-current="true"` on the button. Plain text carries nothing.
   */
  current?: boolean;
  /** How many lines the title may take before it is cut off. Default `1`. */
  lines?: RecordTitleLines;
  /** Classes for the outer element, which give the title its text size and weight. */
  className?: string;
}

/**
 * The title of a record card or a record row: plain text, a link (`href`) or a
 * button (`onClick`), inside a heading when `titleAs` is given. Internal: it is
 * not exported from the package.
 *
 * The link or button carries `data-record-control`, so a click elsewhere on the
 * record can be passed to it, and `aria-current` when the record is current,
 * since a screen reader announces it when focus reaches the element that
 * carries it. It has no focus outline of its own: the record around it draws
 * the ring, because the title is often truncated and a truncating element
 * clips an outline. The record draws the forced-colours outline too, so
 * `forced-colors:!outline-none` keeps off the one the global focus rule would
 * turn on here.
 */
export function RecordTitle({
  title,
  titleAs,
  href,
  onClick,
  current = false,
  lines = 1,
  className,
}: RecordTitleProps) {
  const linesClass = LINES_CLASS[lines];
  let content: ReactNode = title;
  if (href !== undefined) {
    content = (
      <Anchor
        href={href}
        data-record-control=""
        aria-current={current ? 'page' : undefined}
        className="text-inherit no-underline outline-none hover:underline forced-colors:!outline-none"
      >
        {title}
      </Anchor>
    );
  } else if (onClick) {
    // A button is an inline block, so the heading's own line limit does not
    // reach its text: it limits itself, and takes the heading's font.
    content = (
      <button
        type="button"
        data-record-control=""
        onClick={onClick}
        aria-current={current ? 'true' : undefined}
        className={cn(
          'block max-w-full cursor-pointer border-0 bg-transparent p-0 text-start text-inherit outline-none [font:inherit] hover:underline forced-colors:!outline-none',
          linesClass,
        )}
      >
        {title}
      </button>
    );
  }

  const outerClassName = cn('m-0 min-w-0', linesClass, className);
  if (titleAs) {
    return (
      <Heading as={titleAs} className={outerClassName}>
        {content}
      </Heading>
    );
  }
  return <div className={outerClassName}>{content}</div>;
}

RecordTitle.displayName = 'RecordTitle';

'use client';

import {
  createContext,
  forwardRef,
  useContext,
  useMemo,
  type HTMLAttributes,
  type ReactNode,
} from 'react';

import { cn } from '../../utils/cn';

import { descriptionListColumns } from './description-list-columns';

type DescriptionListLayout = 'stacked' | 'inline';

interface DescriptionListContextValue {
  layout: DescriptionListLayout;
  empty: ReactNode;
}

/** What an item uses outside a list: stacked, with a dash for an empty value. */
const DescriptionListContext = createContext<DescriptionListContextValue>({
  layout: 'stacked',
  empty: '—',
});

/** The narrowest a column may be, by layout, when the caller gives no `minItemWidth`. */
const DEFAULT_MIN_ITEM_WIDTH: Record<DescriptionListLayout, string> = {
  stacked: '10rem',
  inline: '18rem',
};

export interface DescriptionListProps extends HTMLAttributes<HTMLDListElement> {
  /**
   * The most columns the list may use. It uses fewer when it is too narrow for
   * them: the columns follow the list's own width, not the window's.
   * @default 1
   */
  columns?: 1 | 2 | 3 | 4;
  /**
   * `'stacked'` puts each term above its value; `'inline'` puts it beside its
   * value, which wraps under the term in a narrow column.
   * @default 'stacked'
   */
  layout?: DescriptionListLayout;
  /**
   * A CSS length: the narrowest a column may be before the list drops to
   * fewer columns, unless the list itself is narrower, in which case there is
   * one column the width of the list. Defaults to `'10rem'` for the stacked
   * layout and `'18rem'` for the inline one.
   */
  minItemWidth?: string;
  /**
   * Shown in place of a value that is `null`, `undefined`, `false` or `''`.
   * `0` is a value and is shown.
   * @default '—'
   */
  empty?: ReactNode;
}

/**
 * A list of term and value pairs, such as the facts about a record
 * ("Status: Active", "Owner: Ada"), rendered as a `<dl>` of
 * `<DescriptionItem>`s.
 *
 *   <DescriptionList columns={2}>
 *     <DescriptionItem term="Status">Active</DescriptionItem>
 *     <DescriptionItem term="Owner">Ada</DescriptionItem>
 *   </DescriptionList>
 *
 * The list is a grid of up to `columns` columns that follows its own width,
 * with no media or container query, so it keeps a usable width wherever it
 * sits: a column is no narrower than `minItemWidth` unless the list itself is
 * narrower, in which case there is one column the width of the list.
 */
export const DescriptionList = forwardRef<HTMLDListElement, DescriptionListProps>(
  function DescriptionList(
    { columns = 1, layout = 'stacked', minItemWidth, empty = '—', className, style, ...props },
    ref,
  ) {
    const context = useMemo(() => ({ layout, empty }), [layout, empty]);
    const gridTemplateColumns = descriptionListColumns(
      columns,
      minItemWidth ?? DEFAULT_MIN_ITEM_WIDTH[layout],
    );
    return (
      <DescriptionListContext.Provider value={context}>
        <dl
          ref={ref}
          className={cn('m-0 grid gap-x-[24px] gap-y-3', className)}
          style={{ gridTemplateColumns, ...style }}
          {...props}
        />
      </DescriptionListContext.Provider>
    );
  },
);

DescriptionList.displayName = 'DescriptionList';

export interface DescriptionItemProps extends HTMLAttributes<HTMLDivElement> {
  /** The term: what the value is, such as "Status". */
  term: ReactNode;
  /** `'full'` makes the item take the whole row of the list. */
  span?: 'full';
  /**
   * The value. A value that is `null`, `undefined`, `false` or `''` shows the
   * list's `empty` instead; `0` is a value and is shown.
   */
  children?: ReactNode;
}

/** Whether a value is one that shows the list's `empty` in its place. */
function isEmptyValue(value: ReactNode): boolean {
  return value === null || value === undefined || value === false || value === '';
}

/**
 * One term and its value in a `DescriptionList`: a `<div>` holding a `<dt>`
 * and a `<dd>`. Outside a list it is stacked and shows `'—'` for an empty
 * value.
 */
export const DescriptionItem = forwardRef<HTMLDivElement, DescriptionItemProps>(
  function DescriptionItem({ term, span, className, children, ...props }, ref) {
    const { layout, empty } = useContext(DescriptionListContext);
    const inline = layout === 'inline';
    return (
      <div
        ref={ref}
        className={cn(
          inline
            ? 'flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-[2px]'
            : 'flex min-w-0 flex-col gap-[2px]',
          span === 'full' && 'col-span-full',
          className,
        )}
        {...props}
      >
        <dt className={cn('text-text-muted text-caption', inline && 'w-[8rem] shrink-0')}>
          {term}
        </dt>
        <dd
          className={cn(
            'text-text text-body m-0 min-w-0 break-words',
            inline && 'min-w-[10rem] flex-1',
          )}
        >
          {isEmptyValue(children) ? empty : children}
        </dd>
      </div>
    );
  },
);

DescriptionItem.displayName = 'DescriptionItem';

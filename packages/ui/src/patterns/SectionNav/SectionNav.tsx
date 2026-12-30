'use client';

import { forwardRef, type HTMLAttributes, type MouseEvent, type ReactNode } from 'react';

import { Anchor } from '../../components/LinkProvider';
import { cn } from '../../utils/cn';
import {
  foldableListClasses,
  foldableScrollerClasses,
  foldableTabClasses,
  tabsListStyles,
  tabsTriggerStyles,
  TabTapArea,
  verticalListClasses,
  verticalRootClasses,
  verticalTabClasses,
  type TabsBreakpoint,
  type TabsLayout,
} from '../Tabs/tab-styles';
import { useRevealInStrip } from '../Tabs/useRevealInStrip';

/**
 * SectionNav — a row, or a column, of links to the sections of an area such
 * as settings, drawn exactly like underline `Tabs`, with the current one
 * marked. They are links, not tabs, because each section is its own page:
 * use `Tabs` when the panels are on the same page.
 *
 * The page decides which section is current from its own route and passes its
 * `id` as `value`; the package matches no routes. Links render through
 * `Anchor`, so an app's `LinkProvider` follows internal addresses.
 *
 * The layout is drawn by CSS alone, as `Tabs` draws its own: each part carries
 * `data-tabs-layout` and styles itself with the `tabs-vertical:` variant. A row
 * that does not fit scrolls sideways, and the current link is scrolled into
 * view when the nav mounts, when `value` changes, when the items change and
 * when the row's width changes.
 *
 * The space under a row is the CSS variable `--strip-space`, which `Tabs` reads
 * too; there is none when it is not set. A column fills the width of the nav.
 */

export interface SectionNavItem {
  /** Stable identifier, matched against `value` to mark the current section. */
  id: string;
  /** The link's text. */
  label: ReactNode;
  /** The section's address. An internal one is followed by the app's `LinkProvider` component. */
  href: string;
  /**
   * A small count or label shown after the text, such as the number of items
   * in the section. It is part of the link's accessible name, so a link reads
   * "Billing 3". `false` and `''` show no badge, so `badge={count > 0 && count}`
   * works; `0` shows "0".
   */
  badge?: ReactNode;
  /**
   * Keeps the link focusable and its `href`, marks it `aria-disabled` and
   * cancels its click, from the mouse and from Enter. The app's link component
   * must not navigate when the click's default is prevented, as a router's
   * link does not.
   */
  disabled?: boolean;
}

export interface SectionNavProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The navigation landmark's name, for example "Settings". */
  label: string;
  /** The sections, in order. */
  items: SectionNavItem[];
  /**
   * The `id` of the current item. The page decides it from its own route; the
   * package matches no routes. With no match, no link is marked current.
   */
  value?: string;
  /**
   * The `aria-current` value of the current link. Default `'page'`. Use
   * `'true'` for a row whose links lead to groups of pages, where the current
   * link marks the group the page is in, not the page itself.
   */
  ariaCurrent?: 'page' | 'true';
  /** A row of links (`'horizontal'`, the default) or a column (`'vertical'`). */
  orientation?: 'horizontal' | 'vertical';
  /**
   * With `orientation="vertical"`, fold the column to a row that scrolls
   * sideways when the window is narrower than this breakpoint (Tailwind's `sm`
   * 40rem, `md` 48rem or `lg` 64rem). The page's layout around the nav should
   * stack below the same width. Ignored for a row.
   */
  collapseBelow?: TabsBreakpoint;
}

// Grows a column's list, and the scroller around it, to the nav's width, so its line stands at the nav's edge.
const columnFillClasses = 'tabs-vertical:flex-1';

// A link has no native `disabled`, so a disabled one cancels its own click.
function cancelClick(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
}

export const SectionNav = forwardRef<HTMLElement, SectionNavProps>(function SectionNav(
  {
    label,
    items,
    value,
    ariaCurrent = 'page',
    orientation = 'horizontal',
    collapseBelow,
    className,
    ...props
  },
  ref,
) {
  const layout: TabsLayout | undefined =
    orientation !== 'vertical'
      ? undefined
      : collapseBelow
        ? `vertical-${collapseBelow}`
        : 'vertical';
  // A row always scrolls sideways when it overflows, and a folded column folds into such a row.
  const scrolls = layout !== 'vertical';
  // A string, so that a new array holding the same items does not snap the strip back.
  const changeKey = JSON.stringify([value, ...items.map((item) => item.id)]);
  const { ref: scrollerRef } = useRevealInStrip('[aria-current]', changeKey);

  const list = (
    <ul
      className={cn(
        tabsListStyles({ variant: 'underline' }),
        layout && verticalListClasses.underline,
        // The list spans its links, so the underline runs under all of them.
        foldableListClasses.underline,
        layout && columnFillClasses,
        'm-0 list-none p-0',
      )}
      data-tabs-layout={layout}
    >
      {items.map((item) => {
        const current = item.id === value;
        const showBadge = item.badge != null && item.badge !== false && item.badge !== '';
        return (
          // In a column the item stacks its link and stretches it across the list,
          // so every link's indicator lands on the list's end border.
          <li key={item.id} className="tabs-vertical:flex-col flex" data-tabs-layout={layout}>
            <Anchor
              href={item.href}
              className={cn(
                tabsTriggerStyles({ variant: 'underline' }),
                layout && verticalTabClasses.underline,
                foldableTabClasses,
                // The inset outline fits inside the scroller's 3px padding.
                'focus-visible:outline-hidden focus-visible:-outline-offset-2',
                'aria-disabled:cursor-not-allowed aria-disabled:opacity-40',
              )}
              data-state={current ? 'active' : undefined}
              aria-current={current ? ariaCurrent : undefined}
              aria-disabled={item.disabled ? 'true' : undefined}
              onClick={item.disabled ? cancelClick : undefined}
              data-tabs-layout={layout}
            >
              <TabTapArea />
              {!showBadge ? (
                item.label
              ) : (
                <>
                  {/* The space keeps the badge a separate word in the link's name; the flex link never draws it. */}
                  {item.label}{' '}
                  <span className="bg-panel-2 text-text-muted text-eyebrow ms-[6px] rounded-full px-[6px] py-px font-mono">
                    {item.badge}
                  </span>
                </>
              )}
            </Anchor>
          </li>
        );
      })}
    </ul>
  );

  return (
    <nav
      ref={ref}
      className={cn(
        'flex min-w-0 flex-col',
        layout && verticalRootClasses,
        scrolls && 'pb-[var(--strip-space,0px)]',
        // Not `tabs-vertical:pb-0`, which would beat a caller's own `pb-*` or `p-*` in the column.
        scrolls && layout && 'tabs-vertical:[--strip-space:0px]',
        className,
      )}
      {...props}
      aria-label={label}
      data-tabs-layout={layout}
    >
      {scrolls ? (
        <div
          ref={scrollerRef}
          className={cn(foldableScrollerClasses, layout && columnFillClasses)}
          data-tabs-layout={layout}
        >
          {list}
        </div>
      ) : (
        list
      )}
    </nav>
  );
});

SectionNav.displayName = 'SectionNav';

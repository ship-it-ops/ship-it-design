'use client';

import * as RadixTabs from '@radix-ui/react-tabs';
import type { VariantProps } from 'class-variance-authority';
import { createContext, forwardRef, useContext, type ReactNode } from 'react';

import { useDirection } from '../../components/DirectionProvider';
import { cn } from '../../utils/cn';

import {
  actionsClasses,
  actionsRowBaseClasses,
  actionsRowClasses,
  actionsScrollerClasses,
  foldableListClasses,
  foldableScrollerClasses,
  foldableTabClasses,
  isFoldable,
  tabsListStyles,
  tabsTriggerStyles,
  TabTapArea,
  verticalListClasses,
  verticalPanelClasses,
  verticalRootClasses,
  verticalTabClasses,
  type TabsBreakpoint,
  type TabsLayout,
  type TabsVariant,
} from './tab-styles';
import { useMediaQuery } from './useMediaQuery';
import { useRevealActiveTab } from './useRevealInStrip';

/**
 * Tabs — two visual styles built on Radix Tabs.
 *
 * `variant="underline"` (default) is the navigation tab style: text labels with
 * a moving 2px underline. `variant="pill"` is the segmented-control style: a
 * rounded panel housing pill buttons. Both share Radix's keyboard semantics
 * (←/→ to move, Home/End to jump, Enter/Space to activate when activation is
 * manual).
 *
 * `orientation="vertical"` draws the tabs in a column beside the panels, and
 * ↑/↓ move between them. With `collapseBelow`, the column folds to a
 * horizontal strip that scrolls sideways below that breakpoint. The layout is
 * drawn by CSS alone: each part carries `data-tabs-layout` and styles itself
 * with the `tabs-vertical:` variant, so the first paint is right before any
 * script runs.
 *
 * `overflow="scroll"` lets a horizontal list that does not fit scroll sideways
 * in the same strip. In both strips the active tab is scrolled into view when
 * the list mounts, when another tab is selected, when tabs are added or removed
 * and when the strip's width changes.
 *
 * The space between a horizontal list and its panel is the CSS variable
 * `--strip-space`, 12px for `underline` and none for `pill` when it is not set.
 */

interface TabsContextValue {
  variant: TabsVariant;
  /** Absent for a horizontal Tabs, which renders as it did before layouts existed. */
  layout?: TabsLayout;
  /** The list sits in a strip that scrolls sideways, at every width or below a breakpoint. */
  scrolls: boolean;
}

const TabsContext = createContext<TabsContextValue>({ variant: 'underline', scrolls: false });

/** The queries for Tailwind's `sm`, `md` and `lg` widths, which the `tabs-vertical:` variant uses too. */
const breakpointQuery: Record<TabsBreakpoint, string> = {
  sm: '(min-width: 40rem)',
  md: '(min-width: 48rem)',
  lg: '(min-width: 64rem)',
};

/** The space under the list. An app sets `--strip-space` to space every strip alike. */
const rootGapClasses: Record<TabsVariant, string> = {
  underline: 'gap-[var(--strip-space,12px)]',
  pill: 'gap-[var(--strip-space,0px)]',
};

export interface TabsProps extends RadixTabs.TabsProps {
  /** Visual style — `underline` (default) or segmented `pill`. */
  variant?: TabsVariant;
  /**
   * With `orientation="vertical"`, fold the column of tabs to a horizontal
   * strip that scrolls sideways when the window is narrower than this
   * breakpoint (Tailwind's `sm` 40rem, `md` 48rem or `lg` 64rem). It watches
   * the window's width, not the container's. Ignored when the Tabs is not
   * vertical.
   */
  collapseBelow?: TabsBreakpoint;
  /**
   * What a horizontal list does with more tabs than fit. `'visible'` (default)
   * lets them run past the end of the list. `'scroll'` scrolls the list
   * sideways in its own box and keeps the active tab in view; inside a flex or
   * grid parent, that parent must be allowed to shrink too. Ignored when the
   * Tabs is vertical, where `collapseBelow` gives a strip that scrolls.
   */
  overflow?: 'visible' | 'scroll';
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  {
    variant = 'underline',
    orientation,
    collapseBelow,
    overflow = 'visible',
    dir,
    className,
    ...props
  },
  ref,
) {
  const direction = useDirection(dir);
  const vertical = orientation === 'vertical';
  const foldBelow = vertical ? collapseBelow : undefined;
  const layout: TabsLayout | undefined = !vertical
    ? undefined
    : foldBelow
      ? `vertical-${foldBelow}`
      : 'vertical';
  const scrolls = vertical ? isFoldable(layout) : overflow === 'scroll';
  // Called on every render; a null query never touches `matchMedia`.
  const wideEnough = useMediaQuery(foldBelow ? breakpointQuery[foldBelow] : null);
  // Match what is drawn, so `aria-orientation` and the arrow keys agree with it.
  const drawnOrientation = vertical && (!foldBelow || wideEnough) ? 'vertical' : 'horizontal';

  return (
    <TabsContext.Provider value={{ variant, layout, scrolls }}>
      <RadixTabs.Root
        ref={ref}
        className={cn(
          'flex flex-col',
          rootGapClasses[variant],
          layout && verticalRootClasses,
          // A flex or grid item is at least as wide as its content by default, so the root
          // would grow to the width of all its tabs and the strip overflow, not scroll.
          scrolls && 'min-w-0',
          className,
        )}
        {...props}
        orientation={drawnOrientation}
        dir={direction}
        data-tabs-layout={layout}
      />
    </TabsContext.Provider>
  );
});

Tabs.displayName = 'Tabs';

export interface TabsListProps extends RadixTabs.TabsListProps {
  /**
   * Controls shown beside the tabs, such as a button. They render after the
   * tab list, outside the element with role `tablist`, which holds only tabs;
   * `ref` and `className` stay on the tab list. In the `underline` variant the
   * baseline runs under them too. In a vertical layout they sit below the tabs.
   */
  actions?: ReactNode;
}

export const TabsList = forwardRef<HTMLDivElement, TabsListProps>(function TabsList(
  { actions, className, ...props },
  ref,
) {
  const { variant, layout, scrolls } = useContext(TabsContext);
  const scrollerRef = useRevealActiveTab();
  const hasActions = Boolean(actions);
  const list = (
    <RadixTabs.List
      ref={ref}
      className={cn(
        tabsListStyles({ variant }),
        layout && verticalListClasses[variant],
        scrolls && foldableListClasses[variant],
        hasActions && variant === 'underline' && 'border-b-0',
        className,
      )}
      {...props}
      data-tabs-layout={layout}
    />
  );
  const scrollable = scrolls ? (
    <div
      ref={scrollerRef}
      className={cn(foldableScrollerClasses, hasActions && actionsScrollerClasses)}
      data-tabs-layout={layout}
    >
      {list}
    </div>
  ) : (
    list
  );
  if (!hasActions) return scrollable;
  return (
    <div
      className={cn(actionsRowBaseClasses, actionsRowClasses[variant])}
      data-tabs-layout={layout}
    >
      {scrollable}
      <div className={cn('shrink-0', actionsClasses[variant])}>{actions}</div>
    </div>
  );
});

TabsList.displayName = 'TabsList';

export interface TabProps extends RadixTabs.TabsTriggerProps {
  children?: ReactNode;
  /**
   * A small count or label shown after the tab's text, such as the number of
   * items behind it. It is part of the tab's accessible name, so a tab reads
   * "Open 12". To announce more than the number, pass a node with its own
   * hidden text, such as `<>12<span className="sr-only"> open issues</span></>`.
   * `false` and `''` show no badge, so `badge={count > 0 && count}` works;
   * `0` shows "0". It has no effect together with `asChild`, because Radix's
   * Slot takes a single child.
   */
  badge?: ReactNode;
}

export const Tab = forwardRef<HTMLButtonElement, TabProps>(function Tab(
  { badge, children, className, ...props },
  ref,
) {
  const { variant, layout, scrolls } = useContext(TabsContext);
  // With `asChild` the children must stay a single element for Radix's Slot, so the badge is left out.
  const showBadge = !props.asChild && badge != null && badge !== false && badge !== '';
  return (
    <RadixTabs.Trigger
      ref={ref}
      className={cn(
        tabsTriggerStyles({ variant }),
        layout && verticalTabClasses[variant],
        scrolls && foldableTabClasses,
        className,
      )}
      {...props}
      data-tabs-layout={layout}
    >
      {/* With `asChild` the children pass through alone, as Radix's Slot needs a single child. */}
      {props.asChild ? (
        children
      ) : !showBadge ? (
        <>
          {children}
          <TabTapArea />
        </>
      ) : (
        <>
          {/* The space keeps the badge a separate word in the tab's name; the flex trigger never draws it. */}
          {children}{' '}
          <span className="bg-panel-2 text-text-muted text-eyebrow ms-[6px] rounded-full px-[6px] py-px font-mono">
            {badge}
          </span>
          <TabTapArea />
        </>
      )}
    </RadixTabs.Trigger>
  );
});

Tab.displayName = 'Tab';

export const TabsContent = forwardRef<HTMLDivElement, RadixTabs.TabsContentProps>(
  function TabsContent({ className, ...props }, ref) {
    const { layout } = useContext(TabsContext);
    return (
      <RadixTabs.Content
        ref={ref}
        className={cn(
          'focus-visible:ring-focus-ring outline-none focus-visible:ring-[3px]',
          layout && verticalPanelClasses,
          className,
        )}
        {...props}
        data-tabs-layout={layout}
      />
    );
  },
);

TabsContent.displayName = 'TabsContent';

export type TabsVariantProps = VariantProps<typeof tabsTriggerStyles>;

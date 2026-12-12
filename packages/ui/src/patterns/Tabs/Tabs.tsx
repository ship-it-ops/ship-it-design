'use client';

import * as RadixTabs from '@radix-ui/react-tabs';
import { cva, type VariantProps } from 'class-variance-authority';
import { createContext, forwardRef, useContext, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

import { useMediaQuery } from './useMediaQuery';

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
 */

type TabsVariant = 'underline' | 'pill';
type TabsBreakpoint = 'sm' | 'md' | 'lg';
type TabsLayout = 'vertical' | `vertical-${TabsBreakpoint}`;

interface TabsContextValue {
  variant: TabsVariant;
  /** Absent for a horizontal Tabs, which renders as it did before layouts existed. */
  layout?: TabsLayout;
}

const TabsContext = createContext<TabsContextValue>({ variant: 'underline' });

/** The queries for Tailwind's `sm`, `md` and `lg` widths, which the `tabs-vertical:` variant uses too. */
const breakpointQuery: Record<TabsBreakpoint, string> = {
  sm: '(min-width: 40rem)',
  md: '(min-width: 48rem)',
  lg: '(min-width: 64rem)',
};

/** A layout that folds to a horizontal strip below a breakpoint. */
function isFoldable(layout: TabsLayout | undefined): boolean {
  return layout !== undefined && layout !== 'vertical';
}

const tabsListStyles = cva('', {
  variants: {
    variant: {
      underline: 'flex gap-6 border-b border-border',
      pill: 'inline-flex gap-1 rounded-base border border-border bg-panel-2 p-[3px]',
    },
  },
});

const tabsTriggerStyles = cva(
  'cursor-pointer outline-none transition-colors duration-(--duration-micro) focus-visible:ring-[3px] focus-visible:ring-focus-ring',
  {
    variants: {
      variant: {
        underline: cn(
          'relative -mb-px inline-flex items-center px-[2px] py-2 text-body',
          'border-b-2 border-transparent text-text-muted',
          'hover:text-text',
          'data-[state=active]:border-accent data-[state=active]:text-text data-[state=active]:font-medium',
        ),
        pill: cn(
          'inline-flex items-center rounded-sm px-[14px] py-[6px] text-body-sm font-normal',
          'text-text-muted hover:text-text',
          'data-[state=active]:bg-panel data-[state=active]:text-text data-[state=active]:font-medium',
          'data-[state=active]:shadow-sm',
        ),
      },
    },
  },
);

/*
 * What the vertical layout adds to each part, written once with the
 * `tabs-vertical:` variant. Never style from Radix's `data-orientation`: with
 * `collapseBelow` it starts horizontal and changes after the first render.
 */
const verticalRootClasses = 'tabs-vertical:flex-row tabs-vertical:gap-6';

const verticalListClasses: Record<TabsVariant, string> = {
  underline:
    'tabs-vertical:flex-col tabs-vertical:gap-1 tabs-vertical:border-b-0 tabs-vertical:border-e',
  // Without `self-start` the root would stretch the pill's background to the panel's height.
  pill: 'tabs-vertical:flex-col tabs-vertical:self-start',
};

const verticalTabClasses: Record<TabsVariant, string> = {
  // The active tab's border colour comes from its own class, so the indicator moves to the inline-end edge.
  underline: cn(
    'tabs-vertical:mb-0 tabs-vertical:-me-px tabs-vertical:justify-start',
    'tabs-vertical:border-b-0 tabs-vertical:border-e-2 tabs-vertical:px-3 tabs-vertical:text-start',
  ),
  pill: 'tabs-vertical:justify-start',
};

const verticalPanelClasses = 'tabs-vertical:min-w-0 tabs-vertical:flex-1';

/*
 * The folded strip scrolls sideways in a wrapper, not on the list: the tabs
 * overlap the list's border by a pixel and the focus ring is a shadow outside
 * the tab, and overflow on the list would clip both. The padding leaves room
 * for the ring on every side; the negative margin gives it back above and
 * below, so the strip never reaches past the Tabs' edges. Above the
 * breakpoint, `flex` stretches the list to the column's height.
 */
const foldableScrollerClasses = cn(
  '-my-[3px] overflow-x-auto p-[3px]',
  'tabs-vertical:my-0 tabs-vertical:flex tabs-vertical:overflow-visible tabs-vertical:p-0',
);

// The underline list spans every tab so its baseline runs under all of them; the pill list is `inline-flex` already.
const foldableListClasses: Record<TabsVariant, string | undefined> = {
  underline: 'w-max min-w-full tabs-vertical:w-auto tabs-vertical:min-w-0',
  pill: undefined,
};

const foldableTabClasses = 'shrink-0 whitespace-nowrap';

/*
 * With `actions`, a row holds the list and then the actions, since an element
 * with role `tablist` should hold only tabs. In the underline variant the row
 * draws the baseline in place of the list, so it runs under the actions too;
 * the tabs still overlap it by a pixel because the row aligns its children to
 * the bottom. In a vertical layout the row is a column that the root stretches
 * to the panel's height, and `justify-start` keeps the actions directly below
 * the list.
 */
const actionsRowBaseClasses = cn(
  'flex justify-between gap-3',
  'tabs-vertical:flex-col tabs-vertical:items-stretch tabs-vertical:justify-start',
);

const actionsRowClasses: Record<TabsVariant, string> = {
  underline: 'items-end border-b border-border tabs-vertical:border-b-0',
  pill: 'items-center',
};

// In the underline variant the actions sit a little above the baseline.
const actionsClasses: Record<TabsVariant, string | undefined> = {
  underline: 'pb-[6px] tabs-vertical:pb-0',
  pill: undefined,
};

// `flex-none` stops the scroller growing down the vertical column, which would push the actions to its bottom.
const actionsScrollerClasses = 'min-w-0 flex-1 tabs-vertical:flex-none';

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
}

export const Tabs = forwardRef<HTMLDivElement, TabsProps>(function Tabs(
  { variant = 'underline', orientation, collapseBelow, className, ...props },
  ref,
) {
  const vertical = orientation === 'vertical';
  const foldBelow = vertical ? collapseBelow : undefined;
  const layout: TabsLayout | undefined = !vertical
    ? undefined
    : foldBelow
      ? `vertical-${foldBelow}`
      : 'vertical';
  // Called on every render; a null query never touches `matchMedia`.
  const wideEnough = useMediaQuery(foldBelow ? breakpointQuery[foldBelow] : null);
  // Match what is drawn, so `aria-orientation` and the arrow keys agree with it.
  const drawnOrientation = vertical && (!foldBelow || wideEnough) ? 'vertical' : 'horizontal';

  return (
    <TabsContext.Provider value={{ variant, layout }}>
      <RadixTabs.Root
        ref={ref}
        className={cn(
          'flex flex-col',
          variant === 'underline' && 'gap-3',
          layout && verticalRootClasses,
          // A flex or grid item is at least as wide as its content by default, so the root
          // would grow to the width of all its tabs and the folded strip overflow, not scroll.
          isFoldable(layout) && 'min-w-0',
          className,
        )}
        {...props}
        orientation={drawnOrientation}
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
  const { variant, layout } = useContext(TabsContext);
  const foldable = isFoldable(layout);
  const hasActions = Boolean(actions);
  const list = (
    <RadixTabs.List
      ref={ref}
      className={cn(
        tabsListStyles({ variant }),
        layout && verticalListClasses[variant],
        foldable && foldableListClasses[variant],
        hasActions && variant === 'underline' && 'border-b-0',
        className,
      )}
      {...props}
      data-tabs-layout={layout}
    />
  );
  const scrollable = foldable ? (
    <div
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
  const { variant, layout } = useContext(TabsContext);
  // With `asChild` the children must stay a single element for Radix's Slot, so the badge is left out.
  const showBadge = !props.asChild && badge != null && badge !== false && badge !== '';
  return (
    <RadixTabs.Trigger
      ref={ref}
      className={cn(
        tabsTriggerStyles({ variant }),
        layout && verticalTabClasses[variant],
        isFoldable(layout) && foldableTabClasses,
        className,
      )}
      {...props}
      data-tabs-layout={layout}
    >
      {/* Without a badge the children pass through alone, as `asChild` needs a single child. */}
      {!showBadge ? (
        children
      ) : (
        <>
          {/* The space keeps the badge a separate word in the tab's name; the flex trigger never draws it. */}
          {children}{' '}
          <span className="bg-panel-2 text-text-muted text-eyebrow ms-[6px] rounded-full px-[6px] py-px font-mono">
            {badge}
          </span>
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

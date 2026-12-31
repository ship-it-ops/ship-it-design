/*
 * Internal: the class constants `Tabs` draws with, shared by `Tabs` and
 * `SectionNav` so a row of section links never drifts from the tabs it looks
 * like. Not exported from the package; `./index.ts` leaves it out.
 *
 * It is a `.tsx` file although it holds no JSX, because some style guard tests
 * scan only `.tsx` files: `radius-literals.test.ts`, `globals.test.ts` (layers,
 * focus rings, accent borders), `action-fill.test.ts` and `no-raw-anchor.test.ts`.
 * Renamed to `.ts`, these classes would slip past them, so keep the extension.
 */

import { cva } from 'class-variance-authority';

import { cn } from '../../utils/cn';

export type TabsVariant = 'underline' | 'pill';
export type TabsBreakpoint = 'sm' | 'md' | 'lg';
export type TabsLayout = 'vertical' | `vertical-${TabsBreakpoint}`;

/** A layout that folds to a horizontal strip below a breakpoint. */
export function isFoldable(layout: TabsLayout | undefined): boolean {
  return layout !== undefined && layout !== 'vertical';
}

export const tabsListStyles = cva('', {
  variants: {
    variant: {
      underline: 'flex gap-6 border-b border-border',
      pill: 'inline-flex gap-1 rounded-base border border-border bg-panel-2 p-[3px]',
    },
  },
});

export const tabsTriggerStyles = cva(
  cn(
    // `TabTapArea` measures from the tab, and `isolate` keeps it above the tab's background.
    'relative isolate min-h-[var(--tap-min)]',
    'cursor-pointer outline-none transition-colors duration-(--duration-micro) focus-visible:ring-[3px] focus-visible:ring-focus-ring',
  ),
  {
    variants: {
      variant: {
        underline: cn(
          '-mb-px inline-flex items-center px-[2px] py-2 text-body',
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

/**
 * Makes a short tab wide enough for a finger without drawing it wider. An
 * element of its own, because the tab's `::after` belongs to the caller, who may
 * draw an underline with it; behind the label, because the label may hold a
 * tooltip or another target for the pointer. Render it last: it is no `span` and
 * not the first child, so a caller's `[&>span]` or `:first-child` does not find it.
 */
export function TabTapArea() {
  return (
    <i
      aria-hidden
      data-tap-area=""
      className="absolute top-1/2 left-1/2 -z-1 h-[max(100%,var(--tap-area))] w-[max(100%,var(--tap-area))] -translate-x-1/2 -translate-y-1/2"
    />
  );
}

/*
 * What the vertical layout adds to each part, written once with the
 * `tabs-vertical:` variant. Never style from Radix's `data-orientation`: with
 * `collapseBelow` it starts horizontal and changes after the first render.
 */
export const verticalRootClasses = 'tabs-vertical:flex-row tabs-vertical:gap-6';

export const verticalListClasses: Record<TabsVariant, string> = {
  underline:
    'tabs-vertical:flex-col tabs-vertical:gap-1 tabs-vertical:border-b-0 tabs-vertical:border-e',
  // Without `self-start` the root would stretch the pill's background to the panel's height.
  pill: 'tabs-vertical:flex-col tabs-vertical:self-start',
};

export const verticalTabClasses: Record<TabsVariant, string> = {
  // The active tab's border colour comes from its own class, so the indicator moves to the inline-end edge.
  underline: cn(
    'tabs-vertical:mb-0 tabs-vertical:-me-px tabs-vertical:justify-start',
    'tabs-vertical:border-b-0 tabs-vertical:border-e-2 tabs-vertical:px-3 tabs-vertical:text-start',
  ),
  pill: 'tabs-vertical:justify-start',
};

export const verticalPanelClasses = 'tabs-vertical:min-w-0 tabs-vertical:flex-1';

/*
 * The folded strip scrolls sideways in a wrapper, not on the list: the tabs
 * overlap the list's border by a pixel and the focus ring is a shadow outside
 * the tab, and overflow on the list would clip both. The padding leaves room
 * for the ring on every side; the negative margin gives it back above and
 * below, so the strip never reaches past the Tabs' edges. `min-h-fit` keeps
 * its height in a column of limited height, where an element that scrolls would
 * otherwise shrink until its tabs are gone; `shrink-0` would keep its width too,
 * in a row, and widen the page. Above the breakpoint, `flex`
 * stretches the list to the column's height. `relative`
 * makes the wrapper the offsetParent `useRevealInStrip` measures from. A
 * horizontal `Tabs` with `overflow="scroll"` and a row of `SectionNav` are this
 * strip at every width.
 */
export const foldableScrollerClasses = cn(
  'relative -my-[3px] min-h-fit overflow-x-auto p-[3px]',
  'tabs-vertical:my-0 tabs-vertical:flex tabs-vertical:min-h-auto tabs-vertical:overflow-visible tabs-vertical:p-0',
);

// The underline list spans every tab so its baseline runs under all of them; the pill list is `inline-flex` already.
export const foldableListClasses: Record<TabsVariant, string | undefined> = {
  underline: 'w-max min-w-full tabs-vertical:w-auto tabs-vertical:min-w-0',
  pill: undefined,
};

export const foldableTabClasses = 'shrink-0 whitespace-nowrap';

/*
 * With `actions`, a row holds the list and then the actions, since an element
 * with role `tablist` should hold only tabs. In the underline variant the row
 * draws the baseline in place of the list, so it runs under the actions too;
 * the tabs still overlap it by a pixel because the row aligns its children to
 * the bottom. In a vertical layout the row is a column that the root stretches
 * to the panel's height, and `justify-start` keeps the actions directly below
 * the list.
 */
export const actionsRowBaseClasses = cn(
  'flex justify-between gap-3',
  'tabs-vertical:flex-col tabs-vertical:items-stretch tabs-vertical:justify-start',
);

export const actionsRowClasses: Record<TabsVariant, string> = {
  underline: 'items-end border-b border-border tabs-vertical:border-b-0',
  pill: 'items-center',
};

// In the underline variant the actions sit a little above the baseline.
export const actionsClasses: Record<TabsVariant, string | undefined> = {
  underline: 'pb-[6px] tabs-vertical:pb-0',
  pill: undefined,
};

// `flex-none` stops the scroller growing down the vertical column, which would push the actions to its bottom.
export const actionsScrollerClasses = 'min-w-0 flex-1 tabs-vertical:flex-none';

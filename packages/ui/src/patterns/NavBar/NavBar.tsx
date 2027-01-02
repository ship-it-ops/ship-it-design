'use client';

import * as RadixNav from '@radix-ui/react-navigation-menu';
import {
  forwardRef,
  useCallback,
  useEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { Drawer } from '../../components/Dialog/Drawer';
import { useDirection } from '../../components/DirectionProvider';
import { Anchor } from '../../components/LinkProvider';
import { cn } from '../../utils/cn';
import { FLIP_IN_RTL } from '../../utils/direction';
import { TAP_AREA } from '../../utils/tap-area';
import { NavItem } from '../Sidebar';

/**
 * NavBar — primary app navigation. The same component renders either as a
 * horizontal top bar (`orientation="horizontal"`) or as a vertical side rail
 * (`orientation="vertical"`); both layouts are driven by the same `items`
 * tree. Items can carry nested `children` to produce dropdowns on
 * horizontal and expand-collapse groups on vertical. Below `md` the bar
 * collapses to a hamburger that opens a Drawer rendering the items
 * vertically (set `responsive={false}` to opt out).
 *
 * Active state can be controlled (`value` + `onValueChange`) or uncontrolled
 * (`defaultValue`). Items with an `href` render as anchors; otherwise as
 * buttons that fire `onValueChange`.
 */

export interface NavBarItem {
  /** Stable identifier — what `value` / `onValueChange` reference. */
  id: string;
  label: ReactNode;
  /**
   * Optional icon node before the label. Use one icon size in a vertical
   * list, so that the labels line up.
   */
  icon?: ReactNode;
  /** When set, item renders as an `<a>`; otherwise as a `<button>`. */
  href?: string;
  /**
   * Trailing badge text. `false` and `''` are no badge, and `0` shows "0":
   * write `badge: count > 0 && count` to show no badge for a count of zero.
   */
  badge?: ReactNode;
  disabled?: boolean;
  /** Nested items — dropdowns on horizontal, expand-groups on vertical. */
  children?: NavBarItem[];
}

export type NavBarOrientation = 'horizontal' | 'vertical';

export interface NavBarProps extends Omit<HTMLAttributes<HTMLElement>, 'defaultValue' | 'title'> {
  /** Layout direction. Default `'horizontal'`. */
  orientation?: NavBarOrientation;
  /** Item tree driving the bar. */
  items: NavBarItem[];
  /**
   * Brand / logo slot rendered at the start. When `responsive` is `true`,
   * `brand` also seeds the mobile Drawer's accessible name, so it should
   * include text — e.g. `<><Logo /> ShipIt</>` rather than `<Logo />` alone.
   * Falls back to `'Navigation'` when omitted.
   */
  brand?: ReactNode;
  /** Trailing slot for secondary actions (avatar, settings, theme toggle, …). */
  actions?: ReactNode;
  /** Controlled active item id. */
  value?: string;
  /** Uncontrolled initial active item id. */
  defaultValue?: string;
  /** Fired when an item is activated. */
  onValueChange?: (id: string) => void;
  /** Pixel width of the vertical rail. Default 240. */
  width?: number;
  /** Collapse to a hamburger drawer below `md`. Default `true`. */
  responsive?: boolean;
}

/** Walks the tree to find whether `activeId` is `item` or any descendant. */
function isActiveTree(item: NavBarItem, activeId: string | undefined): boolean {
  if (item.id === activeId) return true;
  return item.children?.some((c) => isActiveTree(c, activeId)) ?? false;
}

export const NavBar = forwardRef<HTMLElement, NavBarProps>(function NavBar(
  {
    orientation = 'horizontal',
    items,
    brand,
    actions,
    value,
    defaultValue,
    onValueChange,
    width = 240,
    responsive = true,
    className,
    ...props
  },
  ref,
) {
  // `dir` stays in `props` and reaches the root element as the caller wrote
  // it. Radix's menu takes the two directions only, so any other value, such
  // as `auto`, leaves the menu to the provider or the document.
  const { dir } = props;
  const direction = useDirection(dir === 'rtl' || dir === 'ltr' ? dir : undefined);
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string | undefined>(defaultValue);
  const activeId = isControlled ? value : internalValue;
  const [drawerOpen, setDrawerOpen] = useState(false);

  const select = useCallback(
    (id: string) => {
      if (!isControlled) setInternalValue(id);
      onValueChange?.(id);
    },
    [isControlled, onValueChange],
  );

  const handleItemActivate = useCallback(
    (id: string) => {
      select(id);
      setDrawerOpen(false);
    },
    [select],
  );

  const drawerBody = (
    // Distinct aria-label from the desktop <aside>'s <nav> below — when the
    // drawer is open on a viewport that's resizing past `md`, both navs can
    // sit in the DOM together. Identical accessible names would trip axe's
    // `landmark-unique` rule.
    <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
      {items.map((item) => (
        <VerticalItem
          key={item.id}
          item={item}
          activeId={activeId}
          onActivate={handleItemActivate}
        />
      ))}
    </nav>
  );

  // The mobile fallback is intentionally a <div>, not a <header>. The
  // desktop layout (rendered alongside, hidden via media query) already
  // owns the `banner` landmark — two co-existing <header>s in the DOM
  // would trip axe's `landmark-no-duplicate-banner` rule even though only
  // one is visible at a time.
  const mobileBar = responsive ? (
    <div
      className={cn(
        'border-border bg-panel z-overlay sticky top-0 flex h-[52px] items-center gap-4 border-b px-5 md:hidden',
      )}
    >
      <button
        type="button"
        onClick={() => setDrawerOpen(true)}
        aria-label="Open navigation"
        className={cn(
          'text-text-muted hover:text-text focus-visible:ring-focus-ring relative rounded-xs px-2 py-1 text-[18px] outline-none focus-visible:ring-[3px]',
          TAP_AREA,
        )}
      >
        ☰
      </button>
      {brand && (
        <div className="text-body flex flex-1 items-center font-medium whitespace-nowrap">
          {brand}
        </div>
      )}
      {actions && <div className="flex items-center gap-3">{actions}</div>}
    </div>
  ) : null;

  if (orientation === 'horizontal') {
    return (
      <>
        {mobileBar}
        <header
          ref={ref as React.Ref<HTMLElement>}
          className={cn(
            'border-border bg-panel flex h-[52px] items-center gap-4 border-b px-5',
            responsive && 'hidden md:flex',
            className,
          )}
          {...props}
        >
          {brand && <div className="text-body shrink-0 font-medium whitespace-nowrap">{brand}</div>}
          <RadixNav.Root className="relative flex-1" delayDuration={120} dir={direction}>
            {/* Reset list styling. Consumers may render NavBar inside a
                typography/prose wrapper (e.g. MDX content) that injects
                `list-style: disc` and `li { margin }` — neutralize both
                here so the bar looks the same everywhere. */}
            <RadixNav.List className="m-0! flex list-none! items-center gap-1 p-0! [&_li]:m-0!">
              {items.map((item) =>
                item.children?.length ? (
                  <HorizontalDropdown
                    key={item.id}
                    item={item}
                    active={isActiveTree(item, activeId)}
                    activeId={activeId}
                    onActivate={handleItemActivate}
                  />
                ) : (
                  <RadixNav.Item key={item.id}>
                    <HorizontalLink
                      item={item}
                      active={item.id === activeId}
                      onActivate={handleItemActivate}
                    />
                  </RadixNav.Item>
                ),
              )}
            </RadixNav.List>
            <div className="z-popover absolute start-0 top-full flex justify-start">
              <RadixNav.Viewport className="data-[state=open]:animate-[ship-fade-in_120ms_var(--easing-out)]" />
            </div>
          </RadixNav.Root>
          {actions && <div className="flex items-center gap-3">{actions}</div>}
        </header>
        {responsive && (
          <Drawer
            open={drawerOpen}
            onOpenChange={setDrawerOpen}
            side="start"
            title={brand ?? 'Navigation'}
            width={300}
          >
            {drawerBody}
          </Drawer>
        )}
      </>
    );
  }

  return (
    <>
      {mobileBar}
      <aside
        ref={ref as React.Ref<HTMLElement>}
        // Distinguishes this complementary landmark from any other <aside>
        // (e.g. a docs sidebar) that may sit alongside a vertical NavBar on
        // the same page — without it, axe's `landmark-unique` rule fires
        // when both asides land in the DOM.
        aria-label="Primary navigation"
        style={{ width }}
        className={cn(
          'border-border bg-panel flex h-full flex-col gap-2 border-e p-[14px]',
          responsive && 'hidden md:flex',
          className,
        )}
        {...props}
      >
        {brand && <div className="text-body px-2 py-1 font-medium">{brand}</div>}
        {/* The list scrolls, so it clips whatever overhangs it: the padding
            holds the items' 3px focus rings, and the negative margin gives
            the room back so the items stay where they were. It is positioned
            so that a visually hidden label inside it, which is absolute,
            scrolls with the list and cannot widen the page. */}
        <nav
          aria-label="Sidebar navigation"
          className="relative -m-[3px] flex flex-1 flex-col gap-1 overflow-y-auto p-[3px]"
        >
          {items.map((item) => (
            <VerticalItem
              key={item.id}
              item={item}
              activeId={activeId}
              onActivate={handleItemActivate}
            />
          ))}
        </nav>
        {actions && (
          <div className="border-border mt-auto flex flex-col gap-2 border-t pt-3">{actions}</div>
        )}
      </aside>
      {responsive && (
        <Drawer
          open={drawerOpen}
          onOpenChange={setDrawerOpen}
          side="start"
          title={brand ?? 'Navigation'}
          width={300}
        >
          {drawerBody}
        </Drawer>
      )}
    </>
  );
});

NavBar.displayName = 'NavBar';

// ---------- Internal sub-components ----------

interface HorizontalLinkProps {
  item: NavBarItem;
  active: boolean;
  onActivate: (id: string) => void;
}

function HorizontalLink({ item, active, onActivate }: HorizontalLinkProps) {
  const baseClass = cn(
    'flex min-h-[var(--tap-min)] items-center gap-[6px] rounded-xs px-3 py-[6px] text-body outline-none',
    'transition-colors duration-(--duration-micro)',
    'focus-visible:ring-focus-ring focus-visible:ring-[3px]',
    active ? 'bg-accent-dim text-accent-text' : 'text-text hover:bg-panel-2',
    item.disabled && 'pointer-events-none opacity-50',
  );
  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    onActivate(item.id);
  };
  const inner = (
    <>
      {item.icon != null && (
        <span aria-hidden className="opacity-80">
          {item.icon}
        </span>
      )}
      <span>{item.label}</span>
      <ItemBadge active={active}>{item.badge}</ItemBadge>
    </>
  );

  if (item.href) {
    return (
      <RadixNav.Link asChild active={active}>
        <Anchor
          href={item.href}
          aria-current={active ? 'page' : undefined}
          aria-disabled={item.disabled || undefined}
          className={baseClass}
          onClick={handleClick}
        >
          {inner}
        </Anchor>
      </RadixNav.Link>
    );
  }
  return (
    <RadixNav.Link asChild active={active}>
      <button
        type="button"
        aria-current={active ? 'page' : undefined}
        disabled={item.disabled}
        className={baseClass}
        onClick={handleClick}
      >
        {inner}
      </button>
    </RadixNav.Link>
  );
}

interface HorizontalDropdownProps {
  item: NavBarItem;
  active: boolean;
  activeId: string | undefined;
  onActivate: (id: string) => void;
}

function HorizontalDropdown({ item, active, activeId, onActivate }: HorizontalDropdownProps) {
  return (
    <RadixNav.Item>
      <RadixNav.Trigger
        // `group` on the Trigger lets descendants react to the Trigger's
        // own `data-state` attribute via `group-data-[state=open]:…`.
        // Without `group`, child variants like `data-[state=open]:rotate-180`
        // on the chevron span would target the span's own (absent) data-state.
        className={cn(
          'group text-body flex min-h-[var(--tap-min)] items-center gap-1 rounded-xs px-3 py-[6px] outline-none',
          'transition-colors duration-(--duration-micro)',
          'focus-visible:ring-focus-ring focus-visible:ring-[3px]',
          active ? 'bg-accent-dim text-accent-text' : 'text-text hover:bg-panel-2',
          'data-[state=open]:bg-panel-2',
        )}
        disabled={item.disabled}
      >
        {item.icon != null && (
          <span aria-hidden className="opacity-80">
            {item.icon}
          </span>
        )}
        <span>{item.label}</span>
        <ItemBadge active={active}>{item.badge}</ItemBadge>
        <span
          aria-hidden
          className="ms-1 text-[10px] opacity-70 transition-transform group-data-[state=open]:rotate-180"
        >
          ▾
        </span>
      </RadixNav.Trigger>
      <RadixNav.Content className="border-border bg-panel min-w-[220px] rounded-xs border p-2 shadow-lg">
        <ul className="m-0! flex list-none! flex-col gap-[2px] p-0! [&_li]:m-0!">
          {item.children!.map((child) => (
            <li key={child.id}>
              <DropdownLink item={child} active={child.id === activeId} onActivate={onActivate} />
            </li>
          ))}
        </ul>
      </RadixNav.Content>
    </RadixNav.Item>
  );
}

function DropdownLink({ item, active, onActivate }: HorizontalLinkProps) {
  const baseClass = cn(
    'flex min-h-[var(--tap-min)] w-full items-center gap-2 rounded-xs px-2 py-[6px] text-start text-body outline-none',
    'focus-visible:ring-focus-ring focus-visible:ring-[3px]',
    active ? 'bg-accent-dim text-accent-text' : 'text-text hover:bg-panel-2',
    item.disabled && 'pointer-events-none opacity-50',
  );
  const handleClick = (e: MouseEvent<HTMLElement>) => {
    if (item.disabled) {
      e.preventDefault();
      return;
    }
    onActivate(item.id);
  };
  const inner = (
    <>
      {item.icon != null && (
        <span aria-hidden className="opacity-80">
          {item.icon}
        </span>
      )}
      <span className="flex-1">{item.label}</span>
      <ItemBadge active={active}>{item.badge}</ItemBadge>
    </>
  );
  if (item.href) {
    return (
      <RadixNav.Link asChild active={active}>
        <Anchor
          href={item.href}
          aria-current={active ? 'page' : undefined}
          aria-disabled={item.disabled || undefined}
          className={baseClass}
          onClick={handleClick}
        >
          {inner}
        </Anchor>
      </RadixNav.Link>
    );
  }
  return (
    <RadixNav.Link asChild active={active}>
      <button
        type="button"
        aria-current={active ? 'page' : undefined}
        disabled={item.disabled}
        className={baseClass}
        onClick={handleClick}
      >
        {inner}
      </button>
    </RadixNav.Link>
  );
}

interface VerticalItemProps {
  item: NavBarItem;
  activeId: string | undefined;
  onActivate: (id: string) => void;
}

function VerticalItem({ item, activeId, onActivate }: VerticalItemProps) {
  const hasChildren = (item.children?.length ?? 0) > 0;
  const treeActive = isActiveTree(item, activeId);
  // Default the group to expanded when a descendant is active; otherwise
  // collapsed. Consumers who want different behavior can rebuild the tree.
  const [open, setOpen] = useState(treeActive);
  // If the parent later moves activeId into this subtree (e.g. router push
  // to a descendant route while this group is collapsed), force the group
  // open so the active item is visible. Open-only: never auto-collapse —
  // the user may have closed the group deliberately. Driven from an effect
  // (not in-render ref mutation) so a discarded concurrent-mode render
  // can't leave the ref ahead of the committed state and skip the next
  // legitimate transition.
  const prevTreeActive = useRef(treeActive);
  useEffect(() => {
    if (treeActive && !prevTreeActive.current) setOpen(true);
    prevTreeActive.current = treeActive;
  }, [treeActive]);

  if (!hasChildren) {
    const handleClick = (e: MouseEvent<HTMLElement>) => {
      // Always notify; let the link navigate naturally when href is set.
      if (item.disabled) {
        e.preventDefault();
        return;
      }
      onActivate(item.id);
    };
    return (
      <NavItem
        icon={item.icon}
        label={item.label}
        active={item.id === activeId}
        badge={item.badge}
        disabled={item.disabled}
        href={item.href}
        onClick={handleClick}
      />
    );
  }

  return (
    <div className="flex flex-col">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        disabled={item.disabled}
        className={cn(
          'text-body flex min-h-[var(--tap-min)] w-full items-center gap-[10px] rounded-xs px-2 py-[6px] text-start outline-none',
          'transition-colors duration-(--duration-micro)',
          'focus-visible:ring-focus-ring focus-visible:ring-[3px]',
          // The list's 3px of room does not hold the forced-colours outline
          // (2px wide, 2px out), so it is drawn inside the button.
          'focus-visible:-outline-offset-2',
          treeActive ? 'text-text' : 'text-text-muted',
          'hover:bg-panel-2',
          item.disabled && 'pointer-events-none opacity-50',
        )}
      >
        {item.icon != null && (
          <span aria-hidden className="min-w-[14px] shrink-0 text-center opacity-80">
            {item.icon}
          </span>
        )}
        <span className="flex-1 truncate">{item.label}</span>
        <ItemBadge active={treeActive}>{item.badge}</ItemBadge>
        <span aria-hidden className={cn('text-[10px] opacity-60', FLIP_IN_RTL)}>
          {open ? '▾' : '▸'}
        </span>
      </button>
      {open && (
        <div className="border-border ms-[18px] mt-1 flex flex-col gap-[2px] border-s ps-3">
          {item.children!.map((child) => (
            <VerticalItem key={child.id} item={child} activeId={activeId} onActivate={onActivate} />
          ))}
        </div>
      )}
    </div>
  );
}

/** The badge pill, or nothing for an empty badge: the same rule as `NavItem`'s. */
function ItemBadge({ active, children }: { active: boolean; children: ReactNode }) {
  if (children == null || children === false || children === '') return null;
  return (
    <span
      className={cn(
        'text-eyebrow rounded-xs px-[6px] py-px font-mono',
        active ? 'bg-accent text-on-accent' : 'bg-panel-2 text-text-muted',
      )}
    >
      {children}
    </span>
  );
}

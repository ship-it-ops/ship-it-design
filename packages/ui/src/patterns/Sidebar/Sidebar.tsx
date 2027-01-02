'use client';

import {
  forwardRef,
  useCallback,
  useState,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
} from 'react';

import { useDirection } from '../../components/DirectionProvider';
import { Anchor } from '../../components/LinkProvider';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../components/Tooltip';
import { VisuallyHidden } from '../../components/VisuallyHidden';
import { cn } from '../../utils/cn';
import { FLIP_IN_RTL } from '../../utils/direction';

import { useNavRailContext } from './rail-context';

/**
 * Sidebar — primary app navigation column. A simple flex column with the
 * panel background and a border on its end side (the right in a left-to-right
 * page). Compose with `<NavItem>` and `<NavSection>` for the standard ShipIt
 * sidebar shape.
 */

export interface SidebarProps extends HTMLAttributes<HTMLElement> {
  /** Width in pixels. Default 240. */
  width?: number;
}

export const Sidebar = forwardRef<HTMLElement, SidebarProps>(function Sidebar(
  { width = 240, className, style, ...props },
  ref,
) {
  return (
    <aside
      ref={ref}
      style={{ width, ...style }}
      className={cn(
        'border-border bg-panel flex h-full flex-col gap-2 border-e p-[14px]',
        className,
      )}
      {...props}
    />
  );
});

Sidebar.displayName = 'Sidebar';

type NavItemBaseProps = {
  /**
   * Leading glyph or icon node, before the label. A collapsed rail shows only
   * this, so give rail items an icon: without one, a text label shows its
   * first letter and an element label shows no mark at all. The slot is at
   * least 14px wide and grows with its icon, so use one icon size in a list to
   * line the labels up.
   */
  icon?: ReactNode;
  /** Visible label. In a collapsed rail it stays the item's name and shows in a tooltip. */
  label: ReactNode;
  /** Highlights the row in the accent palette. */
  active?: boolean;
  /**
   * Optional trailing badge text. `false` and `''` are no badge, and `0` shows
   * "0": write `badge={count > 0 && count}` to show no badge for a count of
   * zero. A collapsed rail draws the badge as a dot (none for `0`) and shows
   * its words in the item's tooltip.
   */
  badge?: ReactNode;
  /**
   * The words a screen reader hears for the badge, such as "3 unread". Without
   * it, the badge is read as it is shown.
   */
  badgeLabel?: string;
  /** Disabled / read-only display. */
  disabled?: boolean;
};

export type NavItemProps = NavItemBaseProps &
  (
    | ({ href: string } & Omit<HTMLAttributes<HTMLAnchorElement>, keyof NavItemBaseProps>)
    | ({ href?: undefined } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof NavItemBaseProps>)
  );

const ICON_SLOT_CLASS = 'min-w-[14px] shrink-0 text-center opacity-80';

/** The first letter of a text label, upper-cased, or `undefined` for any other label. */
function firstLetter(label: ReactNode): string | undefined {
  if (typeof label !== 'string') return undefined;
  return Array.from(label.trim())[0]?.toUpperCase();
}

function isZero(badge: ReactNode): boolean {
  return badge === 0 || badge === '0';
}

/**
 * Cancels a tooltip trigger's event so Radix skips its own handler, which runs
 * only when the default was left alone.
 */
function stopTooltipOpen(event: SyntheticEvent) {
  event.preventDefault();
}

/**
 * NavItem — one row of a `Sidebar` or `NavBar`: a link when it has an `href`,
 * a button otherwise.
 *
 * Inside an application shell whose rail is collapsed, the row shows only its
 * icon (or the first letter of a text label), keeps its label as its name,
 * shows the label and the words of its badge in a tooltip on hover or focus,
 * and draws its badge as a dot while a screen reader still hears the count.
 * Give rail items an icon.
 */
export const NavItem = forwardRef<HTMLAnchorElement | HTMLButtonElement, NavItemProps>(
  function NavItem(
    { icon, label, active, badge, badgeLabel, href, disabled, className, ...props },
    ref,
  ) {
    // Every hook runs on every render, before any branch.
    const rail = useNavRailContext();
    const direction = useDirection();
    const [tipOpen, setTipOpen] = useState(false);
    const collapsed = rail?.collapsed === true;
    // A tooltip that was open when the rail expanded is never told it closed:
    // Radix reports no close to a tooltip it was told is already closed. Drop
    // that stale `true`, or collapsing the rail later would open the tooltip
    // over an item nobody points at.
    if (!collapsed && tipOpen) setTipOpen(false);

    // An empty badge, such as the `false` of `badge={count > 0 && count}`, is
    // no badge: no pill, no dot and no words. `0` is a badge.
    const hasBadge = badge != null && badge !== false && badge !== '';
    const railBadgeWords = badgeLabel || badge;
    let inner: ReactNode;
    if (collapsed) {
      const letter = icon ? undefined : firstLetter(label);
      inner = (
        <>
          {icon ? (
            <span aria-hidden className={ICON_SLOT_CLASS}>
              {icon}
            </span>
          ) : letter ? (
            <span aria-hidden className={cn(ICON_SLOT_CLASS, 'text-body-sm font-medium')}>
              {letter}
            </span>
          ) : null}
          <VisuallyHidden>{label}</VisuallyHidden>
          {hasBadge && <VisuallyHidden>, {railBadgeWords}</VisuallyHidden>}
          {hasBadge && !isZero(badge) && (
            // Forced colours drop the background, so the dot is repainted in
            // the text colour there.
            <span
              aria-hidden
              className="bg-accent absolute end-[4px] top-[4px] size-[6px] rounded-full forced-colors:bg-[CanvasText]"
            />
          )}
        </>
      );
    } else {
      inner = (
        <>
          {icon && (
            <span aria-hidden className={ICON_SLOT_CLASS}>
              {icon}
            </span>
          )}
          <span className="flex-1 truncate">{label}</span>
          {hasBadge && badgeLabel ? <VisuallyHidden>, {badgeLabel}</VisuallyHidden> : null}
          {hasBadge && (
            <span
              aria-hidden={badgeLabel ? true : undefined}
              className={cn(
                'text-eyebrow rounded-xs px-[6px] py-px font-mono',
                active ? 'bg-accent text-on-accent' : 'bg-panel-2 text-text-muted',
              )}
            >
              {badge}
            </span>
          )}
        </>
      );
    }
    const baseClass = cn(
      'flex min-h-[var(--tap-min)] cursor-pointer items-center gap-[10px] rounded-xs px-2 py-[6px] text-body outline-none',
      'transition-colors duration-(--duration-micro)',
      'focus-visible:ring-[3px] focus-visible:ring-focus-ring focus-visible:outline-hidden focus-visible:-outline-offset-2',
      active ? 'bg-accent-dim text-accent-text' : 'text-text hover:bg-panel-2',
      disabled && 'opacity-50 pointer-events-none',
      collapsed && 'relative justify-center',
      className,
    );
    let item: ReactElement;
    if (href) {
      const { onClick, ...anchorProps } = props as HTMLAttributes<HTMLAnchorElement>;
      // A link has no native `disabled`: `pointer-events-none` stops the
      // mouse but not Enter, so a disabled link cancels its own click and
      // does not pass it to the caller.
      const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
        if (disabled) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      };
      item = (
        <Anchor
          ref={ref as React.Ref<HTMLAnchorElement>}
          href={href}
          aria-current={active ? 'page' : undefined}
          aria-disabled={disabled || undefined}
          className={baseClass}
          {...anchorProps}
          onClick={handleClick}
        >
          {inner}
        </Anchor>
      );
    } else {
      // No href — render a real <button> so Enter/Space activation, focus
      // semantics, and disabled handling come from the platform.
      const buttonProps = props as ButtonHTMLAttributes<HTMLButtonElement>;
      item = (
        <button
          ref={ref as React.Ref<HTMLButtonElement>}
          type="button"
          aria-current={active ? 'page' : undefined}
          disabled={disabled}
          className={cn(baseClass, 'w-full text-start')}
          {...buttonProps}
        >
          {inner}
        </button>
      );
    }
    // Radix's tooltip needs the provider the application shell supplies, so
    // there is no tooltip outside one.
    if (!rail) return item;
    // The wrapper stays whether or not the rail is collapsed, so toggling the
    // rail does not remount the link, and the tooltip is controlled in both
    // states: moving between `open={undefined}` and `open={false}` would make
    // Radix warn on every toggle.
    //
    // While the rail is expanded the tooltip never shows, so the trigger
    // reports no hover or focus either: Radix would still treat it as an
    // opening, closing any other open tooltip in the page and opening the next
    // one with no delay. The caller's own handlers sit on the item and still
    // run.
    //
    // The tooltip shows the item's name: its label and the words of its badge.
    // While it is open, Radix adds its text to the item's description
    // (`aria-describedby`), so a screen reader hears those words twice: once
    // as the item's name and once as its description.
    const stopOpen = collapsed ? undefined : stopTooltipOpen;
    return (
      <Tooltip open={collapsed && tipOpen} onOpenChange={setTipOpen}>
        <TooltipTrigger asChild onPointerMove={stopOpen} onFocus={stopOpen}>
          {item}
        </TooltipTrigger>
        {/* Radix's sides are physical: the tooltip opens away from the
            rail's edge, towards the page. */}
        <TooltipContent side={direction === 'rtl' ? 'left' : 'right'}>
          {label}
          {hasBadge && <>, {railBadgeWords}</>}
        </TooltipContent>
      </Tooltip>
    );
  },
);

NavItem.displayName = 'NavItem';

export interface NavSectionProps extends HTMLAttributes<HTMLDivElement> {
  /** Eyebrow heading. Rendered uppercase, mono, dim. */
  label: ReactNode;
  /** Optional leading glyph or icon node next to the eyebrow. */
  icon?: ReactNode;
  /** Optional trailing element next to the heading (e.g., a `+` add affordance). */
  action?: ReactNode;
  /**
   * When true, the eyebrow becomes a button that toggles the body. The body
   * is hidden when closed. Default `false` — the eyebrow stays static. In a
   * collapsed rail there is no toggle and the body is always shown.
   */
  collapsible?: boolean;
  /** Uncontrolled initial open state. Default `true`. Ignored when `open` is provided. */
  defaultOpen?: boolean;
  /** Controlled open state. */
  open?: boolean;
  /** Fires when the open state changes. */
  onOpenChange?: (open: boolean) => void;
  /**
   * Pixel indent applied to the body. Useful when this section nests other
   * sections — the indent visually anchors children to the eyebrow above.
   * A subtle rail is drawn on the start side of the indent (the left in a
   * left-to-right page). Default `0`. A collapsed rail drops the indent and
   * its rail.
   */
  indent?: number;
}

/**
 * NavSection — a labelled group of `NavItem`s under an eyebrow heading.
 *
 * Inside an application shell whose rail is collapsed, the section draws a
 * thin divider above itself in place of its eyebrow. The eyebrow's label stays
 * in the document for screen readers, visually hidden; its icon, its `action`
 * and its collapsible toggle are not rendered at all, so no invisible control
 * can take focus; the indent is dropped. Its body is always shown there,
 * whatever `open` says, and its stored open state is left untouched, so the
 * section is as it was when the rail expands again. This is a product choice:
 * a rail of icons has no room for the toggle, and a closed section would hide
 * its items with no way to reach them.
 */
export const NavSection = forwardRef<HTMLDivElement, NavSectionProps>(function NavSection(
  {
    label,
    icon,
    action,
    collapsible = false,
    defaultOpen = true,
    open,
    onOpenChange,
    indent = 0,
    className,
    children,
    ...props
  },
  ref,
) {
  const rail = useNavRailContext();
  const railCollapsed = rail?.collapsed === true;
  const isControlled = open !== undefined;
  const [internalOpen, setInternalOpen] = useState(defaultOpen);
  // `open`/`defaultOpen` only matter when `collapsible` is true. A
  // non-collapsible section has no toggle to recover from a hidden body,
  // so always render its children regardless of the (possibly stale)
  // `open` prop a caller may have passed alongside.
  const isOpen = !collapsible || (isControlled ? open : internalOpen);

  const toggle = useCallback(() => {
    const next = !isOpen;
    if (!isControlled) setInternalOpen(next);
    onOpenChange?.(next);
  }, [isOpen, isControlled, onOpenChange]);

  const eyebrowClass =
    'text-text-dim flex items-center gap-[6px] px-2 pt-2 font-mono text-eyebrow tracking-[1.4px] uppercase';
  const bodyIndent = railCollapsed ? 0 : indent;

  // Each slot keeps its place whether or not the rail is collapsed, so
  // toggling the rail does not remount the body and the links in it.
  return (
    <div ref={ref} className={cn('flex flex-col gap-1', className)} {...props}>
      {railCollapsed && <div aria-hidden className="border-border mx-2 border-t" />}
      {railCollapsed ? (
        <VisuallyHidden>{label}</VisuallyHidden>
      ) : collapsible ? (
        // The action sits beside the toggle, not inside it: a button inside a
        // button is invalid HTML, and its click would also toggle the section.
        <div className={eyebrowClass}>
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={toggle}
            className={cn(
              'flex min-h-[var(--tap-min)] min-w-0 flex-1 cursor-pointer items-center gap-[6px] rounded-xs text-start outline-none',
              // The toggle reaches into the row's start and top padding, so its
              // click area and its focus ring are as large as when the toggle
              // was the row itself; the text does not move.
              '-ms-2 -mt-2 ps-2 pt-2',
              // The browser gives a button `text-transform: none`, which
              // Tailwind's preflight does not reset, and its own font, which
              // `font: inherit` replaces even without the preflight.
              'uppercase [font:inherit]',
              'hover:text-text-muted',
              'focus-visible:ring-focus-ring focus-visible:ring-[3px] focus-visible:outline-hidden',
            )}
          >
            {icon != null && (
              <span aria-hidden className="opacity-80">
                {icon}
              </span>
            )}
            <span className="flex-1 text-start">{label}</span>
            <span aria-hidden className={cn('text-[10px] opacity-70', FLIP_IN_RTL)}>
              {isOpen ? '▾' : '▸'}
            </span>
          </button>
          {action}
        </div>
      ) : (
        <div className={eyebrowClass}>
          {icon != null && (
            <span aria-hidden className="opacity-80">
              {icon}
            </span>
          )}
          <span className="flex-1">{label}</span>
          {action}
        </div>
      )}
      {(railCollapsed || isOpen) && (
        <div
          className={cn('flex flex-col gap-[2px]', bodyIndent > 0 && 'border-border ms-2 border-s')}
          style={bodyIndent > 0 ? { paddingInlineStart: bodyIndent } : undefined}
        >
          {children}
        </div>
      )}
    </div>
  );
});

NavSection.displayName = 'NavSection';

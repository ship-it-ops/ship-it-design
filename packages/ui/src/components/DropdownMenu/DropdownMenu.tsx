'use client';

import * as RadixMenu from '@radix-ui/react-dropdown-menu';
import { IconGlyph } from '@ship-it-ui/icons';
import {
  Children,
  forwardRef,
  useId,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from 'react';

import { cn } from '../../utils/cn';
import { Anchor } from '../LinkProvider';

/**
 * The label as the text Radix matches a typed letter against, when it is all
 * text (`Copy {name}` arrives as an array). Otherwise `undefined`, and Radix
 * reads the item's whole text content.
 */
function labelText(children: ReactNode): string | undefined {
  const parts = Children.toArray(children);
  return parts.length > 0 &&
    parts.every((part) => typeof part === 'string' || typeof part === 'number')
    ? parts.join('')
    : undefined;
}

export const DropdownMenuRoot = RadixMenu.Root;
export const DropdownMenuTrigger = RadixMenu.Trigger;
export const DropdownMenuPortal = RadixMenu.Portal;
export const DropdownMenuGroup = RadixMenu.Group;
export const DropdownMenuLabel = RadixMenu.Label;
export const DropdownMenuRadioGroup = RadixMenu.RadioGroup;

export const DropdownMenuContent = forwardRef<HTMLDivElement, RadixMenu.DropdownMenuContentProps>(
  function DropdownMenuContent({ className, sideOffset = 6, align = 'start', ...props }, ref) {
    return (
      <RadixMenu.Portal>
        <RadixMenu.Content
          ref={ref}
          sideOffset={sideOffset}
          align={align}
          className={cn(
            'bg-panel border-border-strong z-popover min-w-[180px] rounded-md border p-1 shadow-lg outline-none',
            'data-[state=open]:animate-[ship-pop-in_140ms_var(--easing-out)]',
            className,
          )}
          {...props}
        />
      </RadixMenu.Portal>
    );
  },
);

DropdownMenuContent.displayName = 'DropdownMenuContent';

export interface MenuItemProps extends RadixMenu.DropdownMenuItemProps {
  /** Icon rendered to the left of the label. */
  icon?: ReactNode;
  /** Trailing hint — typically a kbd shortcut. */
  trailing?: ReactNode;
  /** Style as destructive (red). Doesn't change behavior. */
  destructive?: boolean;
}

const itemBase = cn(
  'flex items-center gap-2 px-[10px] py-[6px] rounded-sm text-body-sm cursor-pointer outline-none',
  // The background alone is too faint to see, so a ring in the focus colour,
  // drawn inside the item, marks the highlighted item too.
  'data-[highlighted]:bg-panel-2',
  'data-[highlighted]:ring-2 data-[highlighted]:ring-inset data-[highlighted]:ring-focus-ring',
  // Forced colours drop the background and the ring above; there
  // `outline-hidden` draws an outline the browser repaints visibly, kept inside
  // the item by the offset.
  'data-[highlighted]:outline-hidden data-[highlighted]:-outline-offset-2',
  'data-[disabled]:opacity-40 data-[disabled]:cursor-not-allowed',
);

/**
 * What every menu item shows: an icon hidden from assistive technology, the
 * label, and a trailing hint whose `trailingId` the item is described by.
 */
function itemParts({
  icon,
  trailing,
  trailingId,
  children,
}: {
  icon?: ReactNode;
  trailing?: ReactNode;
  trailingId: string;
  children?: ReactNode;
}) {
  return (
    <>
      {icon && (
        <span aria-hidden="true" className="w-[14px] text-[12px] opacity-70">
          {icon}
        </span>
      )}
      <span className="flex-1">{children}</span>
      {trailing && (
        <span id={trailingId} aria-hidden="true" className="text-text-dim text-eyebrow font-mono">
          {trailing}
        </span>
      )}
    </>
  );
}

export const MenuItem = forwardRef<HTMLDivElement, MenuItemProps>(function MenuItem(
  {
    icon,
    trailing,
    destructive,
    className,
    children,
    textValue,
    'aria-describedby': ariaDescribedBy,
    ...props
  },
  ref,
) {
  const trailingId = useId();
  return (
    <RadixMenu.Item
      ref={ref}
      className={cn(itemBase, destructive ? 'text-err-text' : 'text-text', className)}
      textValue={textValue ?? labelText(children)}
      aria-describedby={
        trailing ? [ariaDescribedBy, trailingId].filter(Boolean).join(' ') : ariaDescribedBy
      }
      {...props}
    >
      {itemParts({ icon, trailing, trailingId, children })}
    </RadixMenu.Item>
  );
});

MenuItem.displayName = 'MenuItem';

export interface MenuLinkItemProps extends Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'href' | 'onSelect'
> {
  /**
   * Where the item links to. An internal path goes through the app's
   * `LinkProvider`, so its router follows it.
   */
  href: string;
  /** Icon rendered to the left of the label. */
  icon?: ReactNode;
  /** Trailing hint — typically a kbd shortcut. */
  trailing?: ReactNode;
  /** Style as destructive (red). Doesn't change behavior. */
  destructive?: boolean;
  /**
   * Stops the item being chosen and its link being followed: the item keeps
   * its `href`, is marked `aria-disabled`, and cancels its own click with
   * `event.preventDefault()`. The app's link component must not navigate when
   * the click's default is prevented, as router links do not.
   */
  disabled?: boolean;
  /**
   * The text a typed letter is matched against. Defaults to the label when the
   * label is text.
   */
  textValue?: string;
  /**
   * Called when the item is chosen, before the menu closes. Call
   * `event.preventDefault()` to keep the menu open; the link is still followed.
   */
  onSelect?: (event: Event) => void;
}

/**
 * A menu item that is a link, such as "Profile" or "Settings" in an account
 * menu. It renders through `Anchor`, so the app's router follows it; Enter or
 * a click follows it and closes the menu.
 */
export const MenuLinkItem = forwardRef<HTMLAnchorElement, MenuLinkItemProps>(function MenuLinkItem(
  {
    href,
    icon,
    trailing,
    destructive,
    disabled,
    textValue,
    onSelect,
    onClick,
    className,
    children,
    'aria-describedby': ariaDescribedBy,
    ...anchorProps
  },
  ref,
) {
  const trailingId = useId();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    // Radix skips choosing a disabled item but does not stop its click, so the
    // link would still be followed.
    if (disabled) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  // The classes go on the Radix item, not the anchor, so `cn` merges a
  // caller's class over the item's own; Radix's Slot would join both lists.
  return (
    <RadixMenu.Item
      asChild
      disabled={disabled}
      textValue={textValue ?? labelText(children)}
      onSelect={onSelect}
      className={cn(itemBase, destructive ? 'text-err-text' : 'text-text', className)}
      aria-describedby={
        trailing ? [ariaDescribedBy, trailingId].filter(Boolean).join(' ') : ariaDescribedBy
      }
    >
      <Anchor ref={ref} href={href} {...anchorProps} onClick={handleClick}>
        {itemParts({ icon, trailing, trailingId, children })}
      </Anchor>
    </RadixMenu.Item>
  );
});

MenuLinkItem.displayName = 'MenuLinkItem';

export const MenuCheckboxItem = forwardRef<HTMLDivElement, RadixMenu.DropdownMenuCheckboxItemProps>(
  function MenuCheckboxItem({ className, children, textValue, ...props }, ref) {
    return (
      <RadixMenu.CheckboxItem
        ref={ref}
        className={cn(itemBase, 'text-text relative pl-[26px]', className)}
        textValue={textValue ?? labelText(children)}
        {...props}
      >
        <RadixMenu.ItemIndicator className="text-accent-text absolute top-1/2 left-2 flex -translate-y-1/2">
          <IconGlyph name="check" size={12} />
        </RadixMenu.ItemIndicator>
        {children}
      </RadixMenu.CheckboxItem>
    );
  },
);

MenuCheckboxItem.displayName = 'MenuCheckboxItem';

export type MenuRadioItemProps = RadixMenu.DropdownMenuRadioItemProps;

/**
 * One choice of a `DropdownMenuRadioGroup`, such as a theme in a menu of
 * themes. It is checked when its `value` is the group's, and draws a tick.
 */
export const MenuRadioItem = forwardRef<HTMLDivElement, MenuRadioItemProps>(function MenuRadioItem(
  { className, children, textValue, ...props },
  ref,
) {
  return (
    <RadixMenu.RadioItem
      ref={ref}
      className={cn(itemBase, 'text-text relative ps-[26px]', className)}
      textValue={textValue ?? labelText(children)}
      {...props}
    >
      <RadixMenu.ItemIndicator className="text-accent-text absolute start-2 top-1/2 flex -translate-y-1/2">
        <IconGlyph name="check" size={12} />
      </RadixMenu.ItemIndicator>
      {children}
    </RadixMenu.RadioItem>
  );
});

MenuRadioItem.displayName = 'MenuRadioItem';

export const MenuSeparator = forwardRef<HTMLDivElement, RadixMenu.DropdownMenuSeparatorProps>(
  function MenuSeparator({ className, ...props }, ref) {
    return (
      <RadixMenu.Separator
        ref={ref}
        className={cn('bg-border my-1 h-[1px]', className)}
        {...props}
      />
    );
  },
);

MenuSeparator.displayName = 'MenuSeparator';

/** Convenience export so consumers can `<DropdownMenu>...</DropdownMenu>`. */
export const DropdownMenu = RadixMenu.Root;

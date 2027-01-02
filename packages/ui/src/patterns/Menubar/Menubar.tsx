'use client';

import * as RadixMenubar from '@radix-ui/react-menubar';
import { forwardRef, useId, type FC, type ReactNode } from 'react';

import { useDirection } from '../../components/DirectionProvider';
import { cn } from '../../utils/cn';
import { labelText, MENU_ITEM_STATES } from '../../utils/menu-item';
import { withStickyTriggerFocus } from '../../utils/sticky-focus';

/**
 * Menubar — desktop-style horizontal menu strip (File, Edit, View, …) built on
 * Radix Menubar. Owns ARIA + keyboard semantics; ShipIt owns styling.
 *
 * Compose with `<MenubarMenu>` per top-level entry. Inside each menu use
 * `<MenubarTrigger>` (the visible button), `<MenubarContent>` (the dropdown),
 * and `<MenuItem>` / `<MenuSeparator>` from the existing primitive surface.
 */

export const Menubar = forwardRef<HTMLDivElement, RadixMenubar.MenubarProps>(function Menubar(
  { className, dir, ...props },
  ref,
) {
  const direction = useDirection(dir);
  return (
    <RadixMenubar.Root
      ref={ref}
      className={cn(
        // At touch density the bar holds its 44px triggers and its border. At the
        // comfortable density the token is `auto`, which makes this `auto` as well.
        'min-h-[calc(var(--tap-min)+1px)]',
        'border-border bg-panel flex h-[30px] items-center gap-[2px] border-b px-3',
        className,
      )}
      {...props}
      dir={direction}
    />
  );
});

Menubar.displayName = 'Menubar';

export const MenubarMenu: FC<RadixMenubar.MenubarMenuProps> = RadixMenubar.Menu;

export const MenubarTrigger = forwardRef<HTMLButtonElement, RadixMenubar.MenubarTriggerProps>(
  function MenubarTrigger({ className, ...props }, ref) {
    return (
      <RadixMenubar.Trigger
        ref={ref}
        className={cn(
          'text-text text-body-sm min-h-[var(--tap-min)] cursor-pointer rounded-xs border-0 bg-transparent px-[10px] py-1 outline-none',
          'transition-colors duration-(--duration-micro)',
          'data-[state=open]:bg-panel-2 hover:bg-panel-2',
          'focus-visible:ring-focus-ring focus-visible:ring-[3px]',
          className,
        )}
        {...props}
      />
    );
  },
);

MenubarTrigger.displayName = 'MenubarTrigger';

export const MenubarContent = forwardRef<HTMLDivElement, RadixMenubar.MenubarContentProps>(
  function MenubarContent(
    { className, sideOffset = 6, align = 'start', onCloseAutoFocus, ...props },
    ref,
  ) {
    return (
      <RadixMenubar.Portal>
        <RadixMenubar.Content
          ref={ref}
          onCloseAutoFocus={withStickyTriggerFocus(onCloseAutoFocus)}
          sideOffset={sideOffset}
          align={align}
          className={cn(
            'border-border-strong bg-panel z-popover min-w-[180px] rounded-md border p-1 shadow-lg outline-none',
            'data-[state=open]:animate-[ship-pop-in_140ms_var(--easing-out)]',
            className,
          )}
          {...props}
        />
      </RadixMenubar.Portal>
    );
  },
);

MenubarContent.displayName = 'MenubarContent';

// The layout of `MENU_ITEM_BASE`, written out because this item has always
// rendered `rounded-sm` before the padding: the shared list would reorder its
// class attribute.
const itemBase = cn(
  'flex min-h-[var(--tap-min)] items-center gap-2 rounded-sm px-[10px] py-[6px] text-body-sm cursor-pointer outline-none',
  MENU_ITEM_STATES,
);

export interface MenubarItemProps extends RadixMenubar.MenubarItemProps {
  /** Trailing hint — typically a kbd shortcut. */
  trailing?: ReactNode;
  /** Style as destructive (red). */
  destructive?: boolean;
}

export const MenubarItem = forwardRef<HTMLDivElement, MenubarItemProps>(function MenubarItem(
  {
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
    <RadixMenubar.Item
      ref={ref}
      className={cn(itemBase, destructive ? 'text-err-text' : 'text-text', className)}
      textValue={textValue ?? labelText(children)}
      aria-describedby={
        trailing ? [ariaDescribedBy, trailingId].filter(Boolean).join(' ') : ariaDescribedBy
      }
      {...props}
    >
      <span className="flex-1">{children}</span>
      {trailing && (
        <span id={trailingId} aria-hidden="true" className="text-text-dim text-eyebrow font-mono">
          {trailing}
        </span>
      )}
    </RadixMenubar.Item>
  );
});

MenubarItem.displayName = 'MenubarItem';

export const MenubarSeparator = forwardRef<HTMLDivElement, RadixMenubar.MenubarSeparatorProps>(
  function MenubarSeparator({ className, ...props }, ref) {
    return (
      <RadixMenubar.Separator
        ref={ref}
        className={cn('bg-border my-1 h-px', className)}
        {...props}
      />
    );
  },
);

MenubarSeparator.displayName = 'MenubarSeparator';

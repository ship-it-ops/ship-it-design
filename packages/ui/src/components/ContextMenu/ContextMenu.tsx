'use client';

import * as RadixContext from '@radix-ui/react-context-menu';
import { forwardRef, useId, type ReactNode } from 'react';

import { cn } from '../../utils/cn';
import { labelText, MENU_ITEM_BASE } from '../../utils/menu-item';
import { useDirection } from '../DirectionProvider';

/**
 * Radix's context menu root, with Radix's props. It reads in the direction of
 * the `DirectionProvider` around it, else of `dir` on `<html>`; its own `dir`
 * wins.
 */
export function ContextMenuRoot({ dir, ...props }: RadixContext.ContextMenuProps) {
  const direction = useDirection(dir);
  return <RadixContext.Root {...props} dir={direction} />;
}

ContextMenuRoot.displayName = 'ContextMenuRoot';

export const ContextMenuTrigger = RadixContext.Trigger;
export const ContextMenuPortal = RadixContext.Portal;

export const ContextMenuContent = forwardRef<HTMLDivElement, RadixContext.ContextMenuContentProps>(
  function ContextMenuContent({ className, ...props }, ref) {
    return (
      <RadixContext.Portal>
        <RadixContext.Content
          ref={ref}
          className={cn(
            'bg-panel border-border-strong z-popover min-w-[180px] rounded-md border p-1 shadow-lg outline-none',
            'data-[state=open]:animate-[ship-pop-in_140ms_var(--easing-out)]',
            className,
          )}
          {...props}
        />
      </RadixContext.Portal>
    );
  },
);

ContextMenuContent.displayName = 'ContextMenuContent';

export interface ContextMenuItemProps extends RadixContext.ContextMenuItemProps {
  icon?: ReactNode;
  trailing?: ReactNode;
  destructive?: boolean;
}

export const ContextMenuItem = forwardRef<HTMLDivElement, ContextMenuItemProps>(
  function ContextMenuItem(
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
      <RadixContext.Item
        ref={ref}
        className={cn(MENU_ITEM_BASE, destructive ? 'text-err-text' : 'text-text', className)}
        textValue={textValue ?? labelText(children)}
        aria-describedby={
          trailing ? [ariaDescribedBy, trailingId].filter(Boolean).join(' ') : ariaDescribedBy
        }
        {...props}
      >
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
      </RadixContext.Item>
    );
  },
);

ContextMenuItem.displayName = 'ContextMenuItem';

export const ContextMenuSeparator = forwardRef<
  HTMLDivElement,
  RadixContext.ContextMenuSeparatorProps
>(function ContextMenuSeparator({ className, ...props }, ref) {
  return (
    <RadixContext.Separator
      ref={ref}
      className={cn('bg-border my-1 h-[1px]', className)}
      {...props}
    />
  );
});

ContextMenuSeparator.displayName = 'ContextMenuSeparator';

export const ContextMenu = ContextMenuRoot;

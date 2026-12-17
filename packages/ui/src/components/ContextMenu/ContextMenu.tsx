'use client';

import * as RadixContext from '@radix-ui/react-context-menu';
import { Children, forwardRef, useId, type ReactNode } from 'react';

import { cn } from '../../utils/cn';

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

export const ContextMenuRoot = RadixContext.Root;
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
        className={cn(itemBase, destructive ? 'text-err-text' : 'text-text', className)}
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

export const ContextMenu = RadixContext.Root;

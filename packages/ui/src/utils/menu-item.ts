import { Children, type ReactNode } from 'react';

import { cn } from './cn';

// What the items of `DropdownMenu`, `ContextMenu` and `Menubar` have in
// common. It is private to the package: the three menus are separate Radix
// primitives, but an item must look and answer a typed letter the same way in
// each.

/** How a menu item shows that it is highlighted, and that it is disabled. */
export const MENU_ITEM_STATES = cn(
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

/** The classes a menu item starts from: its layout, then {@link MENU_ITEM_STATES}. */
export const MENU_ITEM_BASE = cn(
  'flex min-h-[var(--tap-min)] items-center gap-2 px-[10px] py-[6px] rounded-sm text-body-sm cursor-pointer outline-none',
  MENU_ITEM_STATES,
);

/**
 * The label as the text Radix matches a typed letter against, when it is all
 * text (`Copy {name}` arrives as an array). Otherwise `undefined`, and Radix
 * reads the item's whole text content.
 */
export function labelText(children: ReactNode): string | undefined {
  const parts = Children.toArray(children);
  return parts.length > 0 &&
    parts.every((part) => typeof part === 'string' || typeof part === 'number')
    ? parts.join('')
    : undefined;
}

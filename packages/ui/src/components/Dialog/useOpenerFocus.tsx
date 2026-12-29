'use client';

import { useState } from 'react';

import { focusQuietly } from '../../utils/quiet-focus';

/** Submenus nest: how many menus to climb before giving up on finding a button. */
const MAX_MENU_DEPTH = 10;

/** The button of `menu`: what labels it, else what says it controls it. */
function findMenuButton(menu: Element): Element | null {
  const labelledBy = menu.getAttribute('aria-labelledby');
  const label = labelledBy ? document.getElementById(labelledBy) : null;
  // A menu button with an `id` of its own is not the element the menu names.
  if (label || !menu.id) return label;
  for (const element of document.querySelectorAll('[aria-controls]')) {
    if (element.getAttribute('aria-controls') === menu.id) return element;
  }
  return null;
}

/**
 * The element to return focus to: the one that has focus now or, for an item
 * of a menu, which goes when the menu closes, the menu's button. `null` when
 * nothing has focus or the menu has no button, as a context menu has none.
 */
function findOpener(): HTMLElement | null {
  if (typeof document === 'undefined') return null;
  let element: Element | null = document.activeElement;
  for (let depth = 0; depth < MAX_MENU_DEPTH; depth += 1) {
    const menu = element?.closest('[role="menu"]');
    if (!menu) break;
    element = findMenuButton(menu);
  }
  if (!(element instanceof HTMLElement) || element === document.body) return null;
  return element;
}

/**
 * Remembers what had focus when `open` turned true, for an overlay opened
 * through `open`: it has no Radix trigger to return focus to. Call the
 * returned function at the end of the content's `onCloseAutoFocus`, after the
 * caller's own handler. It focuses the opener, unless the default was
 * prevented, the opener has left the document or something else already has
 * focus.
 */
export function useOpenerFocus(open: boolean | undefined): (event: Event) => void {
  const isOpen = open === true;
  const [wasOpen, setWasOpen] = useState(false);
  const [opener, setOpener] = useState<HTMLElement | null>(null);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    // Read during render on purpose: by the time a layout effect or
    // `onOpenAutoFocus` runs, React has focused a field with `autoFocus`
    // inside the overlay. The opener is kept on close, when it is needed.
    if (isOpen) setOpener(findOpener());
  }

  return (event) => {
    if (event.defaultPrevented || !opener?.isConnected) return;
    const focused = document.activeElement;
    if (focused && focused !== document.body) return;
    event.preventDefault();
    focusQuietly(opener);
  };
}

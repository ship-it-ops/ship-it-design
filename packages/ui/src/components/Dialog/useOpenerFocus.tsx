'use client';

import { useEffect, useRef, useState } from 'react';

import { returnFocusTo } from '../../utils/sticky-focus';

interface Opener {
  element: HTMLElement;
  /** The dialog or drawer `element` is in, if any. */
  panel: Element | null;
  /** The opener of the overlay under this one: the next choice once the panel has gone. */
  below: Opener | null;
}

/** The openers of the overlays that are open, the last opened at the end. */
const openOverlays: Opener[] = [];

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
function findOpener(): Opener | null {
  if (typeof document === 'undefined') return null;
  let element: Element | null = document.activeElement;
  for (let depth = 0; depth < MAX_MENU_DEPTH; depth += 1) {
    const menu = element?.closest('[role="menu"]');
    if (!menu) break;
    element = findMenuButton(menu);
  }
  if (!(element instanceof HTMLElement) || element === document.body) return null;
  const panel = element.closest('[role="dialog"], [role="alertdialog"]');
  return { element, panel, below: panel ? withoutGone(openOverlays.at(-1) ?? null) : null };
}

/**
 * `opener`, or the first under it that has not gone together with its panel.
 * Overlays that keep giving way to each other would otherwise hold every panel
 * there has been.
 */
function withoutGone(opener: Opener | null): Opener | null {
  let kept = opener;
  while (kept?.panel && !kept.panel.isConnected && !kept.element.isConnected) kept = kept.below;
  return kept;
}

/**
 * Where focus goes back to: the opener or, once the panel it was in has gone too,
 * the opener of the overlay under that. An element hidden by an overlay that is
 * still open is never the answer.
 */
function findReturnTarget(opener: Opener): HTMLElement | null {
  if (opener.element.isConnected) return opener.element;
  let { panel, below } = opener;
  while (below && panel && !panel.isConnected) {
    const { element } = below;
    if (element.isConnected) return element.closest('[aria-hidden="true"]') ? null : element;
    ({ panel, below } = below);
  }
  return null;
}

/**
 * Remembers what had focus when `open` turned true, for an overlay opened
 * through `open`: it has no Radix trigger to return focus to.
 *
 * - Call `returnFocus` at the end of the content's `onCloseAutoFocus`, after
 *   the caller's own handler. It focuses the opener, unless the default was
 *   prevented, the opener has left the document or something else already has
 *   focus. An opener that was in a dialog or drawer that has gone too gives way
 *   to what opened that one.
 * - Pass `noteInteractOutside` as the content's `onInteractOutside` when such an
 *   interaction closes the overlay. One that is not `modal` then leaves focus
 *   alone, as Radix does: the user is busy elsewhere on the page, and returning
 *   focus would scroll it back to the opener.
 */
export function useOpenerFocus(open: boolean | undefined, modal = true) {
  const isOpen = open === true;
  const [wasOpen, setWasOpen] = useState(false);
  const [opener, setOpener] = useState<Opener | null>(null);
  if (isOpen !== wasOpen) {
    setWasOpen(isOpen);
    // Read during render on purpose: by the time a layout effect or
    // `onOpenAutoFocus` runs, React has focused a field with `autoFocus`
    // inside the overlay. The opener is kept on close, when it is needed.
    if (isOpen) setOpener(findOpener());
  }

  useEffect(() => {
    if (!isOpen || !opener) return;
    openOverlays.push(opener);
    return () => {
      openOverlays.splice(openOverlays.indexOf(opener), 1);
    };
  }, [isOpen, opener]);

  const interactedOutsideRef = useRef(false);
  useEffect(() => {
    if (!isOpen || modal) return;
    // The app may keep the overlay open after a press outside. Only the last
    // press or key counts, so each new one clears what an earlier one noted.
    const forget = () => {
      interactedOutsideRef.current = false;
    };
    forget();
    document.addEventListener('pointerdown', forget, true);
    document.addEventListener('keydown', forget, true);
    return () => {
      document.removeEventListener('pointerdown', forget, true);
      document.removeEventListener('keydown', forget, true);
    };
  }, [isOpen, modal]);

  return {
    returnFocus: (event: Event) => {
      const target = opener && findReturnTarget(opener);
      if (event.defaultPrevented || !target) return;
      if (!modal && interactedOutsideRef.current) return;
      const focused = document.activeElement;
      if (focused && focused !== document.body) return;
      event.preventDefault();
      returnFocusTo(target);
    },
    noteInteractOutside: () => {
      interactedOutsideRef.current = true;
    },
  };
}

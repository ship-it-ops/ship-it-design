'use client';

import { useCallback, useState } from 'react';

/** What Tab can stop on, before the checks in `takesTab`. */
const CONTROL_SELECTOR = [
  'a[href]',
  'area[href]',
  'button',
  'input:not([type="hidden"])',
  'select',
  'textarea',
  'iframe',
  'audio[controls]',
  'video[controls]',
  'details > summary:first-of-type',
  '[contenteditable]:not([contenteditable="false"])',
  '[tabindex]',
].join(', ');

/** The attributes that can change what `takesTab` says, or whether the content overflows. */
const WATCHED_ATTRIBUTES = [
  'class',
  'contenteditable',
  'controls',
  'disabled',
  'hidden',
  'href',
  'inert',
  'open',
  'style',
  'tabindex',
  'type',
];

function takesTab(element: HTMLElement): boolean {
  // An item of a Radix group (radios, segments, a slider's thumb) counts
  // whatever its state: Radix gives it its Tab stop, or shows it, only after
  // the first measurement, and Radix's focus trap would find the scroller first.
  // One inside a `hidden` part, such as a closed step, does not count.
  if (element.hasAttribute('data-radix-collection-item')) {
    return !element.matches(':disabled, [data-disabled]') && !element.closest('[inert], [hidden]');
  }
  // `tabIndex` alone will not do: browsers report -1 for an editable element
  // without the attribute, and 0 for a link without `href`.
  if (element.hasAttribute('tabindex') && element.tabIndex < 0) return false;
  if (element.matches(':disabled') || element.closest('[inert]')) return false;
  // A browser too old for `checkVisibility` counts a hidden control: the
  // scroller is then as it would be without this hook.
  return element.checkVisibility?.({ visibilityProperty: true, checkVisibilityCSS: true }) ?? true;
}

function needsTabStop(scroller: HTMLElement): boolean {
  // Both sizes are rounded, so a difference of 1px can be nothing to scroll.
  const overflows =
    scroller.scrollHeight - scroller.clientHeight > 1 ||
    scroller.scrollWidth - scroller.clientWidth > 1;
  if (!overflows) return false;
  return !Array.from(scroller.querySelectorAll<HTMLElement>(CONTROL_SELECTOR)).some(takesTab);
}

/**
 * Lets Tab reach a scrolling element, such as the body of a dialog or the box
 * around a wide table, while it overflows and holds nothing else that takes
 * focus: a keyboard user could not scroll it otherwise. Not every browser makes
 * such a scroller focusable by itself, and those that do still report its
 * `tabIndex` as -1. Radix's focus trap goes by that when it wraps Tab around,
 * so in an overlay it can skip the scroller.
 *
 * Spread the result on the scroller, before its `className`, and add the
 * returned `className` to it. `labelId` is the `id` of the element that names
 * the scroller, such as a title or a caption, or `undefined` when there is
 * none: `fallbackLabel` is then its name. While it is not a Tab stop, the
 * scroller gets no attribute and no class.
 */
export function useScrollTabStop(labelId: string | undefined, fallbackLabel = 'Content') {
  const [isTabStop, setIsTabStop] = useState(false);

  // Measured in the ref, not in an effect: Radix focuses the first Tab stop as
  // soon as the overlay has mounted, and has to find this one there.
  const ref = useCallback((scroller: HTMLElement | null) => {
    if (!scroller) return;
    let wasTabStop = false;
    const update = () => {
      // An element that stops being focusable drops its focus to the page, so
      // a scroller that has focus stays a Tab stop until focus leaves it.
      const keepsFocus = wasTabStop && document.activeElement === scroller;
      const next = keepsFocus || needsTabStop(scroller);
      if (next === wasTabStop) return;
      wasTabStop = next;
      setIsTabStop(next);
    };

    // The size of the children too: they can grow while the scroller does not.
    const sizes = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(update);
    const observeSizes = () => {
      sizes?.disconnect();
      for (const element of [scroller, ...scroller.children]) sizes?.observe(element);
    };
    const content = new MutationObserver((mutations) => {
      if (mutations.some(({ type, target }) => type === 'childList' && target === scroller)) {
        observeSizes();
      }
      update();
    });

    update();
    observeSizes();
    content.observe(scroller, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: WATCHED_ATTRIBUTES,
    });
    scroller.addEventListener('blur', update);
    return () => {
      sizes?.disconnect();
      content.disconnect();
      scroller.removeEventListener('blur', update);
      setIsTabStop(false);
    };
  }, []);

  if (!isTabStop) return { ref };
  return {
    ref,
    tabIndex: 0,
    // A group, not a region: a region is a landmark, and a scroller is only
    // part of a place, such as an overlay that already has a name.
    role: 'group',
    'aria-labelledby': labelId,
    'aria-label': labelId ? undefined : fallbackLabel,
    // Drawn inside the scroller, whose edges can be those of a panel or of the
    // window: outside it, the ring would be cut off or lie on the page behind.
    className:
      'outline-none focus-visible:ring-focus-ring focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:outline-hidden focus-visible:-outline-offset-2',
  };
}

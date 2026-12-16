'use client';

import { useCallback, useState } from 'react';

/**
 * Whether an element's content is wider than the element, so that it scrolls
 * sideways. Returns a ref for the element and the answer, measured again when
 * the element or one of its children changes size, and when its children
 * change. `false` on the server and until the first measure. A callback ref,
 * so an element that unmounts and comes back (a tab's content) is watched
 * again.
 *
 * A box that scrolls must be reachable from the keyboard (WCAG 2.1.1): while
 * the answer is `true`, give the box `tabIndex={0}` and a name, with
 * `SCROLL_FOCUS_CLASS` for its focus ring. While its content fits it stays a
 * plain box and no tab stop, as on a wide window.
 */
export function useScrollsSideways(): [(el: HTMLElement | null) => (() => void) | void, boolean] {
  const [scrolls, setScrolls] = useState(false);

  const ref = useCallback((el: HTMLElement | null) => {
    if (!el || typeof ResizeObserver === 'undefined') return;
    // A box whose overflow is visible or hidden at this width does not scroll,
    // however wide its content.
    const measure = () => {
      const { overflowX } = getComputedStyle(el);
      const scroller = overflowX === 'auto' || overflowX === 'scroll';
      setScrolls(scroller && el.scrollWidth > el.clientWidth);
    };
    const resize = new ResizeObserver(measure);
    // Observing reports each element's size once, so this also measures.
    const observe = () => {
      resize.disconnect();
      resize.observe(el);
      for (const child of el.children) resize.observe(child);
    };
    observe();
    // A suspended example swaps its fallback for itself: watch the new child.
    const children = new MutationObserver(observe);
    children.observe(el, { childList: true });
    return () => {
      children.disconnect();
      resize.disconnect();
    };
  }, []);

  return [ref, scrolls];
}

/**
 * The focus ring of a box that takes focus while it scrolls: inside the box,
 * since a parent may clip anything drawn outside it, and an outline that
 * forced colours can show, where the ring's shadow is dropped.
 */
export const SCROLL_FOCUS_CLASS =
  'outline-none focus-visible:ring-[3px] focus-visible:ring-inset focus-visible:ring-focus-ring focus-visible:outline-hidden focus-visible:-outline-offset-2';

'use client';

import { useEffect, useState } from 'react';

import { useDirection } from '../../components/DirectionProvider';
import { directionOf } from '../../utils/direction';

const TAB = '[role="tab"]';
const ACTIVE_TAB = `${TAB}[aria-selected="true"]`;

/** Centres the first match of `selector` in `scroller`, unless all of it is in view already. */
function revealInStrip(scroller: HTMLElement, selector: string) {
  if (scroller.scrollWidth <= scroller.clientWidth) return;
  const current = scroller.querySelector<HTMLElement>(selector);
  if (!current) return;
  // The scroller is `relative`, so it is the element's offsetParent and
  // `offsetLeft` is measured from it, not from the page. In a right-to-left
  // scroller `scrollLeft` runs from 0 at the start to negative values, and an
  // item past the visible part has a negative `offsetLeft` in the same
  // coordinates, so only the range of `scrollLeft` depends on the direction.
  const { scrollLeft, clientWidth, scrollWidth } = scroller;
  const start = current.offsetLeft;
  const end = start + current.offsetWidth;
  if (start >= scrollLeft && end <= scrollLeft + clientWidth) return;
  const centred = start + current.offsetWidth / 2 - clientWidth / 2;
  const max = scrollWidth - clientWidth;
  const [lowest, highest] = directionOf(scroller) === 'rtl' ? [-max, 0] : [0, max];
  // Not `scrollIntoView`, which can scroll the window too.
  scroller.scrollLeft = Math.min(Math.max(centred, lowest), highest);
}

/**
 * Brings the current item of a strip that scrolls sideways into view: the
 * first match of `selector` inside it. It does so when the strip mounts, when
 * `changeKey` changes, when the reading direction changes and when the strip's
 * width changes, as it does when a phone is rotated or a column folds. At any
 * other time the strip stays where the user scrolled it.
 *
 * Put the returned `ref` on the scroller, which carries
 * `foldableScrollerClasses`; `scroller` is that element once it has mounted.
 * Internal to `Tabs` and `SectionNav`.
 */
export function useRevealInStrip(selector: string, changeKey?: string) {
  // State, not a ref object: the scroller comes and goes with the layout.
  const [scroller, ref] = useState<HTMLElement | null>(null);
  // A dependency of the effect below: a browser puts a strip back to its start
  // when its direction flips.
  const direction = useDirection();

  useEffect(() => {
    if (scroller) revealInStrip(scroller, selector);
  }, [scroller, selector, changeKey, direction]);

  useEffect(() => {
    if (!scroller || typeof ResizeObserver === 'undefined') return;
    // An observer also reports a change of height, and once when it starts.
    let lastWidth = scroller.clientWidth;
    const observer = new ResizeObserver(() => {
      const width = scroller.clientWidth;
      if (width === lastWidth) return;
      lastWidth = width;
      revealInStrip(scroller, selector);
    });
    observer.observe(scroller);
    return () => observer.disconnect();
  }, [scroller, selector]);

  return { ref, scroller };
}

function holdsTab(node: Node): boolean {
  return node instanceof Element && (node.matches(TAB) || node.querySelector(TAB) !== null);
}

/**
 * `useRevealInStrip` for a strip of tabs, which also brings the active tab into
 * view when another one is selected and when tabs are added or removed. It
 * watches the DOM, because choosing a tab of an uncontrolled `Tabs` does not
 * render its `TabsList` again. Returns the `ref` for the scroller.
 */
export function useRevealActiveTab() {
  const { ref, scroller } = useRevealInStrip(ACTIVE_TAB);

  useEffect(() => {
    if (!scroller) return;
    const observer = new MutationObserver((mutations) => {
      const tabsChanged = mutations.some(
        ({ type, addedNodes, removedNodes }) =>
          type === 'attributes' || [...addedNodes, ...removedNodes].some(holdsTab),
      );
      if (tabsChanged) revealInStrip(scroller, ACTIVE_TAB);
    });
    // Not `data-state`: a tooltip trigger wrapped around a tab writes its own
    // there, so hovering the tab would pull the strip back.
    observer.observe(scroller, {
      subtree: true,
      childList: true,
      attributeFilter: ['aria-selected'],
    });
    return () => observer.disconnect();
  }, [scroller]);

  return ref;
}

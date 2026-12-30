import { focusQuietly } from './quiet-focus';

/** Whether `element` is in a box with `position: sticky`, or is one. */
function isInStickyBox(element: Element): boolean {
  for (let box: Element | null = element; box; box = box.parentElement) {
    if (getComputedStyle(box).position === 'sticky') return true;
  }
  return false;
}

/**
 * Gives focus back to `element`, scrolling to it as focus does, except in a
 * sticky box: a browser may scroll the page to an element in a sticky header
 * although it is in view.
 */
export function returnFocusTo(element: HTMLElement): void {
  focusQuietly(element, { preventScroll: isInStickyBox(element) });
}

/**
 * For the `onCloseAutoFocus` of content whose Radix trigger takes focus back
 * right after that handler, with no way to tell it not to scroll: keeps the page
 * where it is if the element that got focus is in a sticky box.
 */
export function keepScrollIfStickyTakesFocus(): void {
  const { scrollX, scrollY } = window;
  // Runs once Radix has moved focus and before the browser paints.
  queueMicrotask(() => {
    const focused = document.activeElement;
    if (!focused || !isInStickyBox(focused)) return;
    // Called even if the page has not moved: with `scroll-behavior: smooth` the
    // scroll is yet to start, and this ends it.
    window.scrollTo({ left: scrollX, top: scrollY, behavior: 'instant' });
  });
}

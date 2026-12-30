import { focusQuietly } from './quiet-focus';

/** Whether `element` is in a box with `position: sticky`, or is one. */
export function isInStickyBox(element: Element): boolean {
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

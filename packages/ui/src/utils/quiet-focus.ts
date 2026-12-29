const QUIET_FOCUS_ATTRIBUTE = 'data-quiet-focus';

/**
 * Focuses `element` on the user's behalf, such as when an overlay gives focus
 * back. The element is marked while its focus event fires, so a control that
 * opens something on focus can tell with `isQuietFocus` and stay shut.
 */
export function focusQuietly(element: HTMLElement, options?: FocusOptions): void {
  element.setAttribute(QUIET_FOCUS_ATTRIBUTE, '');
  try {
    element.focus(options);
  } finally {
    element.removeAttribute(QUIET_FOCUS_ATTRIBUTE);
  }
}

/** Whether `element` is being focused by `focusQuietly`. Call it from a focus handler. */
export function isQuietFocus(element: Element): boolean {
  return element.hasAttribute(QUIET_FOCUS_ATTRIBUTE);
}

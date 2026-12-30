import { useCallback, useRef, type ForwardedRef } from 'react';

import { isInStickyBox } from '../utils/sticky-focus';

/** Makes the next focus call on `element`, if made before the current task ends, scroll nothing. */
function preventScrollOnNextFocus(element: HTMLElement): void {
  const focus = element.focus;
  element.focus = (options) => focus.call(element, { ...options, preventScroll: true });
  queueMicrotask(() => {
    // The element's own property goes, and the method it hid is back.
    delete (element as Partial<HTMLElement>).focus;
  });
}

/**
 * For content with a Radix trigger, which focuses the trigger when it closes
 * with no way to tell it not to scroll: keeps that focus from scrolling the page
 * when the trigger is in a sticky box (see `returnFocusTo`). Whether the trigger
 * takes focus is left to Radix, and a scroll the application has started goes on.
 * Give the content both of the props it returns.
 */
export function useStickyTriggerFocus<T extends HTMLElement>(
  ref: ForwardedRef<T>,
  onCloseAutoFocus?: (event: Event) => void,
) {
  const triggerRef = useRef<HTMLElement | null>(null);
  const contentRef = useCallback(
    (content: T | null) => {
      // Found as the content mounts: a trigger names its content only while open.
      const trigger =
        content?.id && document.querySelector(`[aria-controls="${CSS.escape(content.id)}"]`);
      if (trigger instanceof HTMLElement) triggerRef.current = trigger;
      if (typeof ref === 'function') return ref(content);
      if (ref) ref.current = content;
    },
    [ref],
  );
  return {
    ref: contentRef,
    onCloseAutoFocus: (event: Event) => {
      onCloseAutoFocus?.(event);
      const trigger = triggerRef.current;
      if (event.defaultPrevented || !trigger?.isConnected) return;
      if (isInStickyBox(trigger)) preventScrollOnNextFocus(trigger);
    },
  };
}

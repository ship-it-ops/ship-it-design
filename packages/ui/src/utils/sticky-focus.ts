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

let isNextFocusCaught = false;

/** Makes the next focus call in the document, if made before the current task ends, scroll nothing in a sticky box. */
function catchNextFocus(): void {
  if (isNextFocusCaught) return;
  const { prototype } = HTMLElement;
  const { focus } = prototype;
  const restore = () => {
    if (!isNextFocusCaught) return;
    isNextFocusCaught = false;
    prototype.focus = focus;
  };
  // `Reflect.set` does nothing on a frozen prototype, where an assignment throws.
  isNextFocusCaught = Reflect.set(prototype, 'focus', function (this: HTMLElement, options) {
    restore();
    focus.call(this, isInStickyBox(this) ? { ...options, preventScroll: true } : options);
  } satisfies typeof focus);
  queueMicrotask(restore);
}

/**
 * Wraps the `onCloseAutoFocus` of content with a Radix trigger, which focuses the
 * trigger right after this handler with no way to tell it not to scroll: keeps
 * that focus from scrolling the page to a trigger in a sticky box (see
 * `returnFocusTo`). Only Radix knows which element it will focus: a root can have
 * several triggers, and one can be replaced while the content is open. So the call
 * itself is caught. A scroll the application has started goes on.
 */
export function withStickyTriggerFocus(onCloseAutoFocus?: (event: Event) => void) {
  return (event: Event) => {
    onCloseAutoFocus?.(event);
    if (!event.defaultPrevented) catchNextFocus();
  };
}

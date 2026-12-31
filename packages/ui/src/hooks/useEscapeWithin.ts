'use client';

import { useEffect, useRef, type RefObject } from 'react';

/** The key is part of text an input method is composing, tested as Radix's layers do. */
export const isComposing = (event: KeyboardEvent) => event.isComposing || event.keyCode === 229;

/** The elements whose hook is enabled, once for each hook. */
const enabledElements: HTMLElement[] = [];

/**
 * The element that handles each Escape. Chosen once, when the first listener
 * hears the event: React can remove what that one closed before the next runs,
 * and an element further out would then look like the innermost.
 */
const handledBy = new WeakMap<KeyboardEvent, HTMLElement | undefined>();

function innermost(event: KeyboardEvent): HTMLElement | undefined {
  if (!handledBy.has(event)) {
    // The path runs from the target outwards.
    const element = event
      .composedPath()
      .find((node) => enabledElements.includes(node as HTMLElement));
    handledBy.set(event, element as HTMLElement | undefined);
  }
  return handledBy.get(event);
}

/**
 * Calls `handler` on an Escape pressed inside the element `ref` points to
 * while `enabled` is true, and marks the key handled. For a control that
 * dismisses something of its own on Escape (a list, an inline editor) and may
 * sit inside a Dialog, a Drawer or a Popover.
 *
 * Such an overlay closes on an Escape it catches on `document` in the capture
 * phase, before a React key handler on the control runs, unless the key is
 * already handled. So the key is caught first, on the element's `window` in
 * the capture phase, and default-prevented: the control dismisses its own
 * thing and the overlay stays. Propagation is not stopped. The event's path,
 * not its target, says whether it came from inside: a shadow root retargets
 * the event to its host. An Escape typed while an input method composes text
 * only cancels the composition, so it is left alone.
 *
 * When elements of several enabled hooks lie inside each other, only the
 * innermost one's handler is called: the first Escape closes a list inside an
 * inline editor, and the next one the editor.
 *
 * The handler is stored in a ref, as in `useEscape`, so an inline function
 * does not detach and reattach the listener on every render.
 *
 * The element is looked up when `enabled` turns true, not on every render. So
 * pass whether the thing Escape dismisses is shown, not a constant `true`: an
 * element that mounts later would not be found.
 *
 * @example
 * const ref = useRef<HTMLDivElement>(null);
 * const [open, setOpen] = useState(false);
 * useEscapeWithin(ref, () => setOpen(false), open);
 *
 * return (
 *   <div ref={ref}>
 *     <button type="button" aria-expanded={open} onClick={() => setOpen(true)}>
 *       Pick a fruit
 *     </button>
 *     {open && <FruitList />}
 *   </div>
 * );
 */
export function useEscapeWithin<T extends HTMLElement>(
  ref: RefObject<T | null>,
  handler: () => void,
  enabled = true,
) {
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  }, [handler]);
  useEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return;
    const view = element.ownerDocument.defaultView ?? window;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || isComposing(event)) return;
      if (innermost(event) !== element) return;
      event.preventDefault();
      handlerRef.current();
    };
    enabledElements.push(element);
    view.addEventListener('keydown', onKeyDown, { capture: true });
    return () => {
      enabledElements.splice(enabledElements.indexOf(element), 1);
      view.removeEventListener('keydown', onKeyDown, { capture: true });
    };
  }, [ref, enabled]);
}

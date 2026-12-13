import type { MouseEvent } from 'react';

import { clickStartedOnInteractive } from './interactive-target';

/**
 * Passes a plain primary click on a container to the control inside it, such
 * as the link of a table row or of a record card, through the control's own
 * `click()`, so an app's router handles it exactly as a click on the control.
 * Call it from the container's `onClick`; the container is
 * `event.currentTarget`.
 *
 * It does nothing when the container holds no element matching `control`, and
 * leaves to the user or to another element a click that started on a control
 * (the control itself included), one inside an element matching `skip`, one
 * that belongs to a nested container matching `within`, a click with a
 * modifier key or a button other than the primary one, and a click that ended
 * a text selection.
 *
 * @param options.control Selector of the control to click, looked up inside the container.
 * @param options.skip Selector of elements inside the container whose clicks never reach the control.
 * @param options.within Selector of the container's own kind: a click whose
 * nearest element matching it is not this container belongs to a container
 * nested inside this one.
 */
export function forwardClickToControl(
  event: MouseEvent<HTMLElement>,
  options: { control: string; skip?: string; within?: string },
): void {
  const container = event.currentTarget;
  const control = container.querySelector<HTMLElement>(options.control);
  if (!control) return;
  // A click on the control itself (whose own click bubbles back here), on
  // another control inside the container, or on anything portalled in from
  // outside it belongs to that element.
  if (clickStartedOnInteractive(event, container)) return;
  const target = event.target instanceof Element ? event.target : null;
  // A click in an element the caller keeps out, such as a near miss on a
  // row's selection checkbox, must not follow the control.
  if (options.skip !== undefined && target?.closest(options.skip)) return;
  // A container of the same kind nested inside this one handles its own click.
  if (options.within !== undefined && target?.closest(options.within) !== container) return;
  // A modified or non-primary click is the user's to make on the control itself.
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }
  // The click ended a text selection.
  if (window.getSelection()?.toString()) return;
  control.click();
}

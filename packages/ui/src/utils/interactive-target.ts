const INTERACTIVE_SELECTOR = [
  'a',
  'button',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  '[role="button"]',
  '[role="link"]',
  '[role="menuitem"]',
  '[role="option"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[contenteditable="true"]',
].join(', ');

/**
 * Whether a click that reached a handler on `container` started on some other
 * control, so the container should leave it to that control.
 *
 * A target outside `container` counts as a control: React bubbles events
 * through portals, so a menu item rendered elsewhere can reach the handler.
 * Inside `container`, only a control that is itself inside `container` counts,
 * so a container that sits in a `<label>` or a `role="button"` wrapper still
 * handles clicks on its own text. `own` is the container's own control (the
 * button a clickable card renders) and never counts. A target that is not an
 * element gives `false`.
 */
export function clickStartedOnInteractive(
  event: { target: EventTarget | null },
  container: Element,
  own?: Element | null,
): boolean {
  const { target } = event;
  if (!(target instanceof Element)) return false;
  if (!container.contains(target)) return true;
  const control = target.closest(INTERACTIVE_SELECTOR);
  return (
    control !== null && control !== container && control !== own && container.contains(control)
  );
}

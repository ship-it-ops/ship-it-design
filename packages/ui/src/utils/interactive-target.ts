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
  '[role="menuitemcheckbox"]',
  '[role="menuitemradio"]',
  '[role="option"]',
  '[role="checkbox"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
  '[role="slider"]',
  '[role="spinbutton"]',
  '[role="combobox"]',
  '[role="treeitem"]',
  '[contenteditable="true"]',
  '[data-interactive]:not([data-interactive="false"])',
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
 *
 * Controls are native ones, elements with a standard ARIA widget role, and any
 * element that carries `data-interactive` at any value but `"false"`: the
 * attribute says "clicks in here are mine", for a custom control this list
 * cannot recognise, such as the track of a slider, which is a plain `span`,
 * and `data-interactive="false"` takes that back. Like any other control, a
 * `data-interactive` element counts only when it is inside `container`.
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

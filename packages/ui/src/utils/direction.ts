/** A reading direction: left-to-right or right-to-left. */
export type Direction = 'ltr' | 'rtl';

/**
 * The direction `element` is drawn in, as the browser worked it out from the
 * `dir` attributes and the styles around it. For an event handler or a
 * measurement; at render, a component calls `useDirection`.
 */
export function directionOf(element: Element): Direction {
  return getComputedStyle(element).direction === 'rtl' ? 'rtl' : 'ltr';
}

/**
 * Mirrors a glyph where the reading direction is right-to-left, through the
 * `--ship-dir` variable of the stylesheet. A transform does not apply to a
 * plain inline box, so the element needs another display.
 *
 * The string is written out in full so that Tailwind finds it.
 */
export const FLIP_IN_RTL = 'scale-x-[var(--ship-dir,1)]';

/**
 * The scroll position that brings an item of a scrolling box into view, moving
 * the box as little as possible; the current position when the item is already
 * in view. It is used in place of `scrollIntoView`, which can also scroll the
 * page around the box.
 *
 * @param scrollTop The box's current scroll position.
 * @param viewHeight The visible height of the box (`clientHeight`).
 * @param itemTop The item's top within the box's content (`offsetTop`, when the box is positioned).
 * @param itemHeight The item's height (`offsetHeight`).
 */
export function scrollTopToReveal(
  scrollTop: number,
  viewHeight: number,
  itemTop: number,
  itemHeight: number,
): number {
  if (itemTop < scrollTop) return itemTop;
  if (itemTop + itemHeight > scrollTop + viewHeight) return itemTop + itemHeight - viewHeight;
  return scrollTop;
}

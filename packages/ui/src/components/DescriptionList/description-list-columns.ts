/** The gap between two columns of a `DescriptionList`, in pixels (`gap-x-[24px]`). */
const COLUMN_GAP_PX = 24;

/**
 * The `grid-template-columns` of a `DescriptionList`, which follows the list's
 * own width with no media or container query. Read from the inside out: a
 * column is at least the larger of `minItemWidth` and an equal share of the
 * row once the gaps are taken out, so there are never more than `columns`
 * columns; it is never wider than the list (`min(100%, …)`), so a narrow list
 * has one column and does not overflow; and `auto-fill` drops a column
 * whenever `minItemWidth` no longer fits. Internal to DescriptionList.
 */
export function descriptionListColumns(columns: number, minItemWidth: string): string {
  const gaps = (columns - 1) * COLUMN_GAP_PX;
  return `repeat(auto-fill, minmax(min(100%, max(${minItemWidth}, calc((100% - ${gaps}px) / ${columns}))), 1fr))`;
}

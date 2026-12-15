/** One completed move in a sortable list. */
export interface SortableMove {
  id: string;
  /** Its index before the move. */
  from: number;
  /** Its index after the move. */
  to: number;
  /** The item it now follows, or `null` when it is first. */
  afterId: string | null;
  /** The item that now follows it, or `null` when it is last. */
  beforeId: string | null;
}

/** One completed move on a board. */
export interface BoardMove {
  id: string;
  fromColumn: string;
  toColumn: string;
  /** Its index in `toColumn` after the move. */
  index: number;
  /** The card it now follows in `toColumn`, or `null` when it is first. */
  afterId: string | null;
  /** The card that now follows it in `toColumn`, or `null` when it is last. */
  beforeId: string | null;
}

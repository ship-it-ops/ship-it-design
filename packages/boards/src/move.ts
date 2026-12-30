// The arithmetic of a move, shared by the drag, the menu and the dialog of the sortable
// list and the board. Pure functions: no React, no DOM. A list is a board of one column.
import type { BoardMove, SortableMove } from './types';

/** The ids of one column, in order, and which moves it allows. */
export interface ColumnIds {
  id: string;
  ids: readonly string[];
  /** Whether it takes cards from other columns. */
  acceptsDrop: boolean;
  /** `false`: its own cards cannot change their order in it. Left out, they can. */
  reorderable?: boolean;
}

/** An index in a column. */
export interface Place {
  column: string;
  index: number;
}

/** The items on either side of `index` in `ids`. */
export function neighbours(
  ids: readonly string[],
  index: number,
): { afterId: string | null; beforeId: string | null } {
  return {
    afterId: index > 0 ? (ids[index - 1] ?? null) : null,
    beforeId: ids[index + 1] ?? null,
  };
}

/** Whether `index` is a whole number from 0 to `last`. */
function inRange(index: number, last: number): boolean {
  return Number.isInteger(index) && index >= 0 && index <= last;
}

/**
 * The order after moving `id` to index `to`, and the move. `null` when `id` is not in `ids`,
 * when `to` is not an index of `ids`, or when `to` is where the item already is.
 */
export function reorder(
  ids: readonly string[],
  id: string,
  to: number,
): { ids: string[]; move: SortableMove } | null {
  const from = ids.indexOf(id);
  if (from < 0 || !inRange(to, ids.length - 1) || to === from) return null;
  const next = ids.filter((other) => other !== id);
  next.splice(to, 0, id);
  return { ids: next, move: { id, from, to, ...neighbours(next, to) } };
}

/** Where the item is, or `null` when no column holds it. */
export function placeOf(columns: readonly ColumnIds[], id: string): Place | null {
  for (const column of columns) {
    const index = column.ids.indexOf(id);
    if (index >= 0) return { column: column.id, index };
  }
  return null;
}

/**
 * The columns as they are for the card `id`, where `allows` says whether that card may move to a
 * column or, for its own column, change its place there. A refusal closes another column, and
 * keeps the order of the card's own. `allows` can only refuse: it opens no closed column.
 */
export function columnsFor(
  columns: readonly ColumnIds[],
  id: string,
  allows?: (column: string) => boolean,
): readonly ColumnIds[] {
  if (!allows) return columns;
  const own = placeOf(columns, id)?.column;
  return columns.map((column) => {
    if (allows(column.id)) return column;
    return column.id === own
      ? { ...column, reorderable: false }
      : { ...column, acceptsDrop: false };
  });
}

/**
 * The columns after moving the card `id` to `to`, and the move. `to.index` is the card's index
 * in `to.column` once it is there, counted without the card in its own column. `null` when the
 * card or the column is unknown, when the index is out of range, when nothing would change, when
 * `to.column` is another column that does not accept drops, or when it is the card's own and
 * cannot be reordered.
 */
export function moveCard(
  columns: readonly ColumnIds[],
  id: string,
  to: Place,
): { columns: ColumnIds[]; move: BoardMove } | null {
  const from = placeOf(columns, id);
  const target = columns.find((column) => column.id === to.column);
  if (!from || !target) return null;
  const own = target.id === from.column;
  if (own ? target.reorderable === false : !target.acceptsDrop) return null;
  if (!inRange(to.index, own ? target.ids.length - 1 : target.ids.length)) return null;
  if (own && to.index === from.index) return null;

  let targetIds: string[] = [];
  const next = columns.map((column) => {
    if (column.id !== from.column && column.id !== to.column) return column;
    const ids = column.ids.filter((other) => other !== id);
    if (column.id === to.column) {
      ids.splice(to.index, 0, id);
      targetIds = ids;
    }
    return { ...column, ids };
  });
  return {
    columns: next,
    move: {
      id,
      fromColumn: from.column,
      toColumn: to.column,
      index: to.index,
      ...neighbours(targetIds, to.index),
    },
  };
}

/**
 * How many places the card can take in `column`: its length, plus one when it is not the card's
 * own column. 0 for an unknown column.
 */
export function placesIn(columns: readonly ColumnIds[], id: string, column: string): number {
  const target = columns.find((c) => c.id === column);
  if (!target) return 0;
  return target.ids.includes(id) ? target.ids.length : target.ids.length + 1;
}

/**
 * The moves a menu can offer for the item: up and to the top unless it is first in its column,
 * down and to the bottom unless it is last, and the other columns that accept drops, in order.
 * `reorder` is whether the item's column can be reordered at all: without it, none of the four.
 */
export function menuMoves(
  columns: readonly ColumnIds[],
  id: string,
): {
  up: boolean;
  down: boolean;
  top: boolean;
  bottom: boolean;
  reorder: boolean;
  columns: string[];
} {
  const place = placeOf(columns, id);
  const own = place && columns.find((column) => column.id === place.column);
  if (!place || !own) {
    return { up: false, down: false, top: false, bottom: false, reorder: false, columns: [] };
  }
  const canReorder = own.reorderable !== false;
  const notFirst = canReorder && place.index > 0;
  const notLast = canReorder && place.index < own.ids.length - 1;
  return {
    up: notFirst,
    down: notLast,
    top: notFirst,
    bottom: notLast,
    reorder: canReorder,
    columns: columns.filter((c) => c.id !== own.id && c.acceptsDrop).map((c) => c.id),
  };
}

/**
 * A string that is equal for two sets of columns exactly when they hold the same ids in the
 * same columns in the same order.
 */
export function signature(columns: readonly ColumnIds[]): string {
  return JSON.stringify(columns.map((column) => [column.id, column.ids]));
}

// What to tell the user about a move, and when. The components cannot know whether their caller
// will apply a move, apply it late, refuse it or put it back, and a person may make a second move
// before the caller has answered the first. Each item's move is kept on its own, by item id, until
// the data shows it at its place, the caller refuses it, ten seconds pass (the hook that uses this
// keeps one timer per item and calls `expired`), or a data change leaves it elsewhere while no
// move reported before it is pending. A move the data has shown is then watched for a put-back
// until the item leaves its place, or a reported move takes an item from beside it or puts one
// there. Pure functions: every one returns a new state and never changes the one it is given.
import { neighbours, placeOf, type ColumnIds, type Place } from './move';

export interface PendingMove {
  id: string;
  /** Where the item was on screen before the move. */
  from: Place;
  /** Where the move puts it. */
  to: Place;
  /** At `to`: the item it follows (`null` when first) and the item that follows it (`null` when last). */
  afterId: string | null;
  beforeId: string | null;
  /** At `from`, before the move: the item it followed and the item that followed it, or `null`. */
  fromAfterId: string | null;
  fromBeforeId: string | null;
  source: 'menu' | 'drag';
}

export interface FeedbackState {
  /** Moves reported and not yet answered, by item id, in the order they were reported. */
  pending: ReadonlyMap<string, PendingMove>;
  /** Moves the data has shown, kept to notice a put-back, by item id. */
  settled: ReadonlyMap<string, PendingMove>;
}

export type FeedbackEvent = {
  kind: 'moved' | 'notMoved' | 'putBack';
  id: string;
  place: Place;
  focus: boolean;
};

export interface FeedbackResult {
  state: FeedbackState;
  /** In the order to announce them: often none, sometimes more than one. */
  events: FeedbackEvent[];
}

/** No move pending or settled. */
export const idle: FeedbackState = { pending: new Map(), settled: new Map() };

/**
 * Whether the data shows the move made: the item is in `to.column`, and either its index there
 * is `to.index`, or it sits between `afterId` and `beforeId`. The second rule still counts the
 * move when another item was added above it meanwhile. In another column that keeps its order any
 * place counts: such a column is often sorted, so the caller decides where the item goes.
 */
function atPlace(move: PendingMove, columns: readonly ColumnIds[]): boolean {
  const column = columns.find((c) => c.id === move.to.column);
  if (!column) return false;
  const index = column.ids.indexOf(move.id);
  if (index < 0) return false;
  if (index === move.to.index) return true;
  if (column.reorderable === false && move.from.column !== column.id) return true;
  const around = neighbours(column.ids, index);
  return around.afterId === move.afterId && around.beforeId === move.beforeId;
}

/**
 * Whether the item is back where the move took it from: in `from.column`, between the items it
 * sat between before the move. Its index alone would not do: moves of other items can bring an
 * item nobody moved back to its old index.
 */
function backAtStart(move: PendingMove, columns: readonly ColumnIds[]): boolean {
  const column = columns.find((c) => c.id === move.from.column);
  const index = column ? column.ids.indexOf(move.id) : -1;
  if (!column || index < 0) return false;
  const around = neighbours(column.ids, index);
  return around.afterId === move.fromAfterId && around.beforeId === move.fromBeforeId;
}

/** Moving with the menu takes focus along with the item; a drag leaves it where it is. */
function takesFocus(move: PendingMove): boolean {
  return move.source === 'menu';
}

/** A copy of `map` without `id`. */
function without(map: ReadonlyMap<string, PendingMove>, id: string): Map<string, PendingMove> {
  const next = new Map(map);
  next.delete(id);
  return next;
}

/** A move was reported to the caller, and the caller did not refuse it. */
export function reported(state: FeedbackState, move: PendingMove): FeedbackState {
  // A new move of an item replaces its earlier one, and goes to the end.
  const pending = without(state.pending, move.id);
  pending.set(move.id, move);
  // An item comes back between the items it left without being moved itself only when the user
  // moves an item from beside it or to beside it. So the settled moves of the items this move
  // leaves and joins are no longer watched: their return is not called a put-back.
  const settled = without(state.settled, move.id);
  for (const id of [move.fromAfterId, move.fromBeforeId, move.afterId, move.beforeId]) {
    if (id !== null) settled.delete(id);
  }
  return { pending, settled };
}

/** The item's move was answered with no move: not moved, at its place in `columns`. */
function answeredUnmoved(
  state: FeedbackState,
  id: string,
  columns: readonly ColumnIds[],
): FeedbackResult {
  const move = state.pending.get(id);
  if (!move) return { state, events: [] };
  const place = placeOf(columns, id);
  return {
    state: { pending: without(state.pending, id), settled: new Map(state.settled) },
    events: place ? [{ kind: 'notMoved', id, place, focus: takesFocus(move) }] : [],
  };
}

/** The caller refused the item's move: its callback returned `false`. `columns` is the data now. */
export function refused(
  state: FeedbackState,
  id: string,
  columns: readonly ColumnIds[],
): FeedbackResult {
  return answeredUnmoved(state, id, columns);
}

/** Ten seconds passed with no answer to the item's move. `columns` is the data now. */
export function expired(
  state: FeedbackState,
  id: string,
  columns: readonly ColumnIds[],
): FeedbackResult {
  return answeredUnmoved(state, id, columns);
}

/** The data changed (its `signature` differs). `columns` is the data now. */
export function dataChanged(state: FeedbackState, columns: readonly ColumnIds[]): FeedbackResult {
  const pending = new Map<string, PendingMove>();
  const settled = new Map(state.settled);
  const events: FeedbackEvent[] = [];

  // Pending moves, in the order they were reported. A caller that saves before it applies
  // answers moves in that order, so while an earlier move was pending when this change arrived,
  // the change may answer only that one: a later move not yet shown stays pending.
  let earlierPending = false;
  for (const move of state.pending.values()) {
    const place = placeOf(columns, move.id);
    if (!place) {
      // The item is no longer in the data.
    } else if (atPlace(move, columns)) {
      settled.set(move.id, move);
      events.push({ kind: 'moved', id: move.id, place, focus: takesFocus(move) });
    } else if (earlierPending) {
      pending.set(move.id, move);
    } else {
      events.push({ kind: 'notMoved', id: move.id, place, focus: takesFocus(move) });
    }
    earlierPending = true;
  }

  // Moves settled by an earlier change, whose item has no move pending: kept while the item is
  // still at its place, a put-back when it is back between the items it left, dropped otherwise.
  for (const move of state.settled.values()) {
    if (state.pending.has(move.id) || atPlace(move, columns)) continue;
    settled.delete(move.id);
    const place = placeOf(columns, move.id);
    if (place && backAtStart(move, columns)) {
      events.push({ kind: 'putBack', id: move.id, place, focus: false });
    }
  }

  return { state: { pending, settled }, events };
}

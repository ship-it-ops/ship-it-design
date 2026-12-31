'use client';

import {
  closestCorners,
  DndContext,
  useDroppable,
  type ClientRect,
  type CollisionDetection,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  type SortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn, Heading, StatusRegion, type HeadingLevel } from '@ship-it-ui/ui';
import {
  memo,
  useCallback,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from 'react';

import {
  ACCESSIBILITY,
  assignRef,
  DRAGGED_ROW,
  NO_MOVES,
  useDragSensors,
  useDropPointer,
  useDroppedLayout,
  useEscapeGuard,
  useHandleMap,
  useReducedMotion,
  useScrollLimit,
} from './dnd';
import type { PendingMove } from './feedback';
import { defaultSortableLabels, withDefaultLabels, type SortableLabels } from './labels';
import {
  columnsFor,
  menuMoves,
  moveCard,
  neighbours,
  placeOf,
  placesIn,
  type ColumnIds,
  type Place,
} from './move';
import { MoveDialog } from './MoveDialog';
import { MoveHandle, type MenuMove } from './MoveHandle';
import type { BoardMove } from './types';

/** One column of a `Board`. */
export interface BoardColumn<T> {
  /** Unique on the board, and different from every card's id: both are drop targets. */
  id: string;
  /** The column's heading; also read aloud in announcements and shown in the move menu. */
  title: string;
  /** The column's cards, in the order to show them. */
  items: readonly T[];
  /** Beside the heading, such as a count. */
  header?: ReactNode;
  /** Between the heading and the cards. */
  lead?: ReactNode;
  /** Below the cards, such as an "Add card" button. */
  footer?: ReactNode;
  /** Shown in the column's list when it has no cards. */
  empty?: ReactNode;
  /**
   * `false`: the column takes no card from another column, by dragging or from the menu. Its own
   * cards can still leave it and move within it. Default `true`.
   */
  acceptsDrop?: boolean;
  /**
   * `false`: the column's cards cannot change their order in it, by dragging or from the menu.
   * They can still leave it, and a card from another column enters where it is dropped, unless
   * `acceptsDrop` is `false`. Default `true`.
   */
  reorderable?: boolean;
}

/** What `renderCard` is told about the card it renders, besides the item. */
export interface BoardCardState {
  /** The card's handle, to place inside the card; `null` on a read-only board. */
  handle: ReactNode;
  /** Whether the card is being dragged. */
  dragging: boolean;
}

export interface BoardProps<T> extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The columns, in order, each with its cards. The board is controlled: it shows these. */
  columns: readonly BoardColumn<T>[];
  /** Unique across the whole board and stable. */
  getId: (item: T) => string;
  /** The card's name, read aloud and used in its handle's name ("Move {label}"). */
  getLabel: (item: T) => string;
  /**
   * The card's content. Place `handle` inside it. Must not return an `li`. For a large board,
   * define it outside the render or with `useCallback`.
   */
  renderCard: (item: T, state: BoardCardState) => ReactNode;
  /**
   * Called once for each completed move. Apply it at once, or later after saving. Return `false`
   * to refuse it: a dragged card goes back at once and the board announces that it was not
   * moved. A move neither applied nor refused within 10 seconds is announced as not moved.
   */
  onMove: (move: BoardMove) => void | false;
  /**
   * Whether a card may move to the column with the id `toColumn`; for the column the card is in,
   * whether it may change its place there. The card's menu and its "Move to…" dialog leave out
   * what this refuses, a dragged card passes over a column it refuses, and a move it refuses only
   * as it is made is announced as not moved. It can only refuse: a column with
   * `acceptsDrop: false` or `reorderable: false` stays so whatever this returns. Called while a card's menu or dialog is
   * open, when a drag starts and just before a move is made, so keep it quick and free of side
   * effects.
   */
  canMove?: (item: T, toColumn: string) => boolean;
  /**
   * Called with each sentence the board announces to screen readers, never an empty one: for a
   * page that also shows it (a status line, a toast).
   */
  onAnnounce?: (message: string) => void;
  /** Names the board. Required. */
  'aria-label': string;
  /** The level of each column's heading. Default `'h3'`. */
  columnHeadingAs?: HeadingLevel;
  /** Cards without handles, for a board that cannot be changed now. */
  readOnly?: boolean;
  /** Replaces any of the board's words: the handle's name, the menu's items and the announcements. */
  labels?: Partial<SortableLabels>;
}

type RenderCard = (item: unknown, state: BoardCardState) => ReactNode;

/** What the card whose menu is open needs. Worked out for that card only. */
interface OpenMenu {
  enabled: Readonly<Record<MenuMove, boolean>>;
  /** Whether the card's column can be reordered: without it, the menu leaves the four moves out. */
  reorder: boolean;
  columnTargets: readonly { id: string; title: string }[];
  onMove: (id: string, move: MenuMove) => void;
  onMoveToColumn: (column: string) => void;
  /** Opens the card's "Move to…" dialog. Left out when the dialog would have no column to offer. */
  onMoveTo?: (theme: string | undefined) => void;
}

/** What every card on the board is given: one object, equal across renders that change none of it. */
interface CardShared {
  labels: SortableLabels;
  /** Cards do not animate under `prefers-reduced-motion`. */
  reducedMotion: boolean;
  renderCard: RenderCard;
  onOpen: (id: string) => void;
  onClose: () => void;
  focusHandle: (id: string) => void;
  registerHandle: (id: string, node: HTMLButtonElement | null) => void;
}

/** A closed menu makes no move: only the card whose menu is open is given its handlers. */
const NO_MOVE = () => undefined;

/** What a read-only board tells `renderCard`. */
const READ_ONLY: BoardCardState = { handle: null, dragging: false };

const NO_IDS: readonly string[] = [];

/** Moves no card aside: for the dragged card's own column when its order is kept. */
const keepOrder: SortingStrategy = () => null;

/**
 * The columns of `data`, each with its ids taken from `local` (the layout of a drag under way,
 * or of a drop) and the ids the data no longer holds left out. A column `local` does not have
 * keeps the data's ids, less any `local` shows elsewhere. Columns themselves, and whether they
 * take drops, always come from the data. An ids array is reused when nothing is left out of it,
 * so a column whose cards did not change is given the same array.
 */
function shownFrom(
  local: readonly ColumnIds[] | null,
  data: readonly ColumnIds[],
  held: ReadonlyMap<string, unknown>,
): readonly ColumnIds[] {
  if (!local) return data;
  const byColumn = new Map(local.map((column) => [column.id, column]));
  const placed = new Set(local.flatMap((column) => column.ids));
  return data.map((column) => {
    const own = byColumn.get(column.id);
    if (!own) return { ...column, ids: column.ids.filter((id) => !placed.has(id)) };
    const ids = own.ids.every((id) => held.has(id))
      ? own.ids
      : own.ids.filter((id) => held.has(id));
    return { ...column, ids };
  });
}

/**
 * `layout` with the card `id` moved into the column `over` belongs to, when that is another
 * column: at its end when `over` is the column itself, else before the card `over`, or after it
 * when `below`. In the column of `kept`, it goes back to that place instead, wherever `over` is.
 * Within the column the card is in nothing changes: the sorting strategy shows it.
 */
function moveOver(
  layout: readonly ColumnIds[],
  id: string,
  over: string,
  below: boolean,
  kept: Place | null,
): readonly ColumnIds[] {
  const from = placeOf(layout, id);
  const target =
    layout.find((column) => column.id === over) ??
    layout.find((column) => column.ids.includes(over));
  if (!from || !target || target.id === from.column) return layout;
  let index = target.ids.length;
  if (target.id === kept?.column) index = kept.index;
  else if (target.id !== over) index = target.ids.indexOf(over) + (below ? 1 : 0);
  return layout.map((column) => {
    if (column.id === from.column) {
      return { ...column, ids: column.ids.filter((other) => other !== id) };
    }
    if (column.id !== target.id) return column;
    const ids = [...column.ids];
    ids.splice(index, 0, id);
    return { ...column, ids };
  });
}

/** Whether the middle of `dragged` is below the middle of `card`. */
function belowMiddle(dragged: ClientRect, card: ClientRect): boolean {
  return dragged.top + dragged.height / 2 > card.top + card.height / 2;
}

interface BoardCardProps {
  id: string;
  item: unknown;
  label: string;
  /** Whether the card's column takes a drop now. */
  droppable: boolean;
  /** The card's menu while it is open, else `null`. */
  menu: OpenMenu | null;
  shared: CardShared;
}

/** One card a person can drag by its handle. */
const BoardCard = memo(function BoardCard({
  id,
  item,
  label,
  droppable,
  menu,
  shared,
}: BoardCardProps) {
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging } =
    useSortable({
      id,
      disabled: { draggable: false, droppable: !droppable },
      transition: shared.reducedMotion ? null : undefined,
    });
  const handle = (
    <MoveHandle
      id={id}
      label={label}
      labels={shared.labels}
      open={menu !== null}
      enabled={menu ? menu.enabled : NO_MOVES}
      reorder={menu?.reorder}
      columnTargets={menu?.columnTargets}
      onMoveToColumn={menu?.onMoveToColumn}
      onMoveTo={menu?.onMoveTo}
      onOpen={shared.onOpen}
      onClose={shared.onClose}
      onMove={menu ? menu.onMove : NO_MOVE}
      focusHandle={shared.focusHandle}
      registerHandle={shared.registerHandle}
      listeners={listeners}
      setActivatorNodeRef={setActivatorNodeRef}
    />
  );
  return (
    <li
      ref={setNodeRef}
      data-board-card={id}
      data-dragging={isDragging ? 'true' : undefined}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={DRAGGED_ROW}
    >
      {shared.renderCard(item, { handle, dragging: isDragging })}
    </li>
  );
});

BoardCard.displayName = 'BoardCard';

interface LaneFrameProps {
  column: BoardColumn<unknown>;
  headingAs: HeadingLevel;
  /** Whether the column shows no card: its list then holds `empty`, when it has one. */
  bare: boolean;
  /** The list's ref, which makes it a drop target. */
  listRef?: (node: HTMLElement | null) => void;
  children: ReactNode;
}

/** A column: its heading and `header`, its `lead`, the list of its cards, and its `footer`. */
function LaneFrame({ column, headingAs, bare, listRef, children }: LaneFrameProps) {
  const headingId = useId();
  const showEmpty = bare && column.empty !== undefined && column.empty !== null;
  return (
    // Below `md`, 85% of the board's own width, so one column is in view at a time wherever the
    // board sits, beside a sidebar or in a drawer; from `md`, the columns share the width.
    <div className="bg-panel-2 flex shrink-0 basis-[85%] snap-start flex-col gap-2 rounded-md p-2 md:min-w-[240px] md:flex-1">
      <div className="flex items-center justify-between gap-2">
        <Heading as={headingAs} id={headingId} className="text-title-sm text-text m-0 font-medium">
          {column.title}
        </Heading>
        {column.header}
      </div>
      {column.lead}
      {/* The list fills the column, so an empty column takes a drop over its whole height. */}
      <ul
        ref={listRef}
        aria-labelledby={headingId}
        data-board-list={column.id}
        className="m-0 flex min-h-[44px] flex-1 list-none flex-col gap-2 p-0"
      >
        {showEmpty ? <li className="text-text-muted text-body-sm">{column.empty}</li> : children}
      </ul>
      {column.footer}
    </div>
  );
}

interface LaneProps {
  column: BoardColumn<unknown>;
  /** The ids of the cards the column shows, in order. */
  ids: readonly string[];
  byId: ReadonlyMap<string, unknown>;
  getLabel: (item: unknown) => string;
  headingAs: HeadingLevel;
  /** Whether the column takes a drop now. */
  open: boolean;
  /** Whether the dragged card started in the column and cannot change its place there. */
  keepsOrder: boolean;
  /** The id of the card whose menu is open, when that card is in this column. */
  menuCard: string | null;
  /** That card's menu. */
  menu: OpenMenu | null;
  shared: CardShared;
}

/** A column whose cards can be dragged, and whose list takes a drop when it is open. */
const SortableLane = memo(function SortableLane({
  column,
  ids,
  byId,
  getLabel,
  headingAs,
  open,
  keepsOrder,
  menuCard,
  menu,
  shared,
}: LaneProps) {
  // The list is a drop target of its own, so an empty column takes a drop.
  const { setNodeRef } = useDroppable({ id: column.id, disabled: !open });
  return (
    <SortableContext
      id={column.id}
      items={ids as string[]}
      strategy={keepsOrder ? keepOrder : verticalListSortingStrategy}
    >
      <LaneFrame column={column} headingAs={headingAs} bare={ids.length === 0} listRef={setNodeRef}>
        {ids.map((id) => {
          const item = byId.get(id);
          return (
            <BoardCard
              key={id}
              id={id}
              item={item}
              label={getLabel(item)}
              droppable={open}
              menu={id === menuCard ? menu : null}
              shared={shared}
            />
          );
        })}
      </LaneFrame>
    </SortableContext>
  );
});

SortableLane.displayName = 'SortableLane';

interface ReadOnlyLaneProps {
  column: BoardColumn<unknown>;
  ids: readonly string[];
  byId: ReadonlyMap<string, unknown>;
  headingAs: HeadingLevel;
  renderCard: RenderCard;
}

/** A column of a read-only board: its cards, with no handles. */
const ReadOnlyLane = memo(function ReadOnlyLane({
  column,
  ids,
  byId,
  headingAs,
  renderCard,
}: ReadOnlyLaneProps) {
  return (
    <LaneFrame column={column} headingAs={headingAs} bare={ids.length === 0}>
      {ids.map((id) => (
        <li key={id} data-board-card={id}>
          {renderCard(byId.get(id), READ_ONLY)}
        </li>
      ))}
    </LaneFrame>
  );
});

ReadOnlyLane.displayName = 'ReadOnlyLane';

/**
 * Board — columns of cards, such as "To do", "Doing" and "Done". Each card has one handle:
 * dragging it with a pointer or a finger moves the card within its column, to another column or
 * into an empty one, and a click on it, or Enter, Space or ArrowDown while it has focus, opens a
 * menu with the four moves within the column, "Move to the top of" each other column that takes
 * cards, and "Move to…", which opens a dialog where the card's column and position are chosen. A
 * column with `acceptsDrop: false` takes no card from another column, one with
 * `reorderable: false` keeps the order of its cards, and `canMove` refuses single moves.
 *
 * The board is controlled: it reports each move once through `onMove` and shows the columns it
 * is given. After a drop it keeps showing the card where it was dropped while the caller saves,
 * and it announces what became of each move through a status region.
 */
export function Board<T>(props: BoardProps<T> & { ref?: Ref<HTMLElement> }) {
  const {
    columns,
    getId,
    getLabel,
    renderCard,
    onMove,
    canMove,
    onAnnounce,
    columnHeadingAs = 'h3',
    readOnly = false,
    labels: labelOverrides,
    className,
    ref,
    ...sectionProps
  } = props;
  const labels = useMemo(
    () => withDefaultLabels(defaultSortableLabels, labelOverrides),
    [labelOverrides],
  );

  // The data: each column's card ids, and each card by id.
  const data = useMemo<readonly ColumnIds[]>(
    () =>
      columns.map((column) => ({
        id: column.id,
        ids: column.items.map((item) => getId(item)),
        acceptsDrop: column.acceptsDrop !== false,
        reorderable: column.reorderable !== false,
      })),
    [columns, getId],
  );
  const byId = useMemo(() => {
    const map = new Map<string, T>();
    for (const column of columns) for (const item of column.items) map.set(getId(item), item);
    return map;
  }, [columns, getId]);

  // The layout of a drag under way: the card shows in the column it is over before the parent
  // knows anything. Set when a drag starts, and never copied from the props during a drag.
  const [layout, setLayout] = useState<readonly ColumnIds[] | null>(null);
  // The dragged card's column when its drag started: a closed column takes it back.
  const [homeColumn, setHomeColumn] = useState<string | null>(null);
  // The columns as they were for the dragged card when its drag started: see `screenColumnsFor`.
  const [dragColumns, setDragColumns] = useState<readonly ColumnIds[] | null>(null);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  // The card whose "Move to…" dialog is open, and the theme its handle's menu was given.
  const [dialogFor, setDialogFor] = useState<string | null>(null);
  const [dialogTheme, setDialogTheme] = useState<string | undefined>(undefined);
  const reducedMotion = useReducedMotion();
  const { focusHandle, registerHandle, isOwnHandle, hadFocus } = useHandleMap();
  const escape = useEscapeGuard();
  const scrollLimit = useScrollLimit();
  const sensors = useDragSensors();
  // The card the dragged card was put beside as it entered another column, and on which side.
  const entered = useRef<{ card: string; below: boolean } | null>(null);
  // The nearest target, as `closestCorners` finds it, but the dragged card itself while it is
  // over the card it was put beside on entering a column, on that side. That card would
  // otherwise stay the target, and the sorting would show the dragged card, and the drop put it,
  // in that card's place: above a card it was put below.
  const detection = useCallback<CollisionDetection>((args) => {
    const collisions = closestCorners(args);
    const first = collisions[0];
    const beside = entered.current;
    const rect = first && args.droppableRects.get(first.id);
    if (!beside || !first || first.id !== beside.card || !rect) return collisions;
    if (belowMiddle(args.collisionRect, rect) !== beside.below) return collisions;
    return [{ id: args.active.id }, ...collisions.slice(1)];
  }, []);
  const pointer = useDropPointer(detection);
  const sectionRef = useRef<HTMLElement | null>(null);

  const closeMenu = useCallback(() => setMenuFor(null), []);

  function titleOf(column: string): string {
    return columns.find((other) => other.id === column)?.title ?? column;
  }

  const drops = useDroppedLayout<readonly ColumnIds[]>({
    columns: data,
    sentence: (event) => {
      const item = byId.get(event.id);
      const where = {
        label: item === undefined ? event.id : getLabel(item),
        column: titleOf(event.place.column),
        position: event.place.index + 1,
        total: data.find((column) => column.id === event.place.column)?.ids.length ?? 0,
      };
      if (event.kind === 'moved') return labels.movedTo(where);
      if (event.kind === 'putBack') return labels.putBackIn(where);
      return labels.notMovedIn(where);
    },
    focusHandle,
    isOwnHandle,
    hadFocus,
    onAnnounce,
  });

  // The columns on screen: the layout of a drop while a dragged move in it waits, else the data.
  // A drag starts from them, and every move is computed against them.
  const screenColumns = useMemo(
    () => shownFrom(drops.dropped, data, byId),
    [drops.dropped, data, byId],
  );
  // What the board renders: the layout of a drag under way, else the columns on screen.
  const shownColumns = useMemo(
    () => (layout ? shownFrom(layout, data, byId) : screenColumns),
    [layout, data, byId, screenColumns],
  );

  /**
   * The columns on screen as they are for one card, with what `canMove` refuses it closed. Only
   * for a card whose menu or dialog is open, whose drag starts, or that is about to move: it
   * calls the parent.
   */
  function screenColumnsFor(id: string): readonly ColumnIds[] {
    const item = byId.get(id);
    if (!canMove || item === undefined) return screenColumns;
    return columnsFor(screenColumns, id, (column) => canMove(item, column));
  }

  /** The columns the card's dialog offers: its own when it can be reordered, then the others. */
  function dialogColumnsOf(own: string, moves: ReturnType<typeof menuMoves>): string[] {
    return moves.reorder ? [own, ...moves.columns] : moves.columns;
  }

  /**
   * Every completed move, from a drag or the menu, goes through here: `offered` are the columns
   * the user chose the place in. `canMove` is asked again, as its answer may have changed since:
   * a move it refuses only now is not reported, and is announced as one `onMove` refused. While
   * an earlier move of the card waits for the caller, nothing is said of it: the answer to that
   * one is announced, and the card stays where it was dropped.
   */
  function commit(
    id: string,
    to: Place,
    source: PendingMove['source'],
    offered: readonly ColumnIds[],
  ) {
    const allowed = moveCard(screenColumnsFor(id), id, to);
    const refusedNow = !allowed && moveCard(offered, id, to) !== null && !drops.isPending(id);
    const made = allowed ?? (refusedNow ? moveCard(screenColumns, id, to) : null);
    if (!made) return;
    const { move, columns: result } = made;
    const from = placeOf(screenColumns, move.id);
    const fromIds = screenColumns.find((column) => column.id === from?.column)?.ids;
    if (!from || !fromIds) return;
    const answer = allowed ? onMove(move) : false;
    const around = neighbours(fromIds, from.index);
    drops.settle(
      {
        id: move.id,
        from,
        to: { column: move.toColumn, index: move.index },
        afterId: move.afterId,
        beforeId: move.beforeId,
        fromAfterId: around.afterId,
        fromBeforeId: around.beforeId,
        source,
      },
      answer,
      screenColumns,
      result,
    );
  }

  /** Moves the card to `to` in the columns on screen, as the menu and its dialog do. */
  function moveTo(id: string, to: Place) {
    // A menu move waits for the data: the columns on screen do not change until it shows it.
    commit(id, to, 'menu', screenColumns);
  }

  function moveWithin(id: string, kind: MenuMove) {
    const place = placeOf(screenColumns, id);
    const column = place && screenColumns.find((other) => other.id === place.column);
    if (!place || !column) return;
    const index =
      kind === 'up'
        ? place.index - 1
        : kind === 'down'
          ? place.index + 1
          : kind === 'top'
            ? 0
            : column.ids.length - 1;
    moveTo(id, { column: column.id, index });
  }

  function moveToColumn(id: string, column: string) {
    moveTo(id, { column, index: 0 });
  }

  function openDialog(id: string, theme: string | undefined) {
    setDialogFor(id);
    setDialogTheme(theme);
  }

  /** Whether the dragged card cannot change its place in the column its drag started in. */
  const keepsHomeOrder =
    dragColumns?.find((column) => column.id === homeColumn)?.reorderable === false;

  /** Whether a column takes a drop now: while a card is dragged, of that card. */
  function isOpen(column: BoardColumn<T>): boolean {
    if (column.id === homeColumn) return true;
    const forCard = dragColumns?.find((other) => other.id === column.id);
    return column.acceptsDrop !== false && forCard?.acceptsDrop !== false;
  }

  function handleDragStart({ active }: DragStartEvent) {
    escape.start();
    scrollLimit.start(sectionRef.current);
    entered.current = null;
    const id = String(active.id);
    setHomeColumn(placeOf(screenColumns, id)?.column ?? null);
    setDragColumns(screenColumnsFor(id));
    // The columns on screen, not the props: a card dropped before the parent applied its move
    // stays in its new column during this drag.
    setLayout(screenColumns);
  }

  function handleDragOver({ active, over }: DragOverEvent) {
    if (!over) return;
    // Below the card it is over when its own middle is below that card's: judged by its top
    // edge, a card held low over another would still go above it.
    const translated = active.rect.current.translated;
    const below = translated !== null && belowMiddle(translated, over.rect);
    const id = String(active.id);
    const overId = String(over.id);
    const from = layout && placeOf(layout, id);
    const target = layout?.find((column) => column.id === overId || column.ids.includes(overId));
    const kept = keepsHomeOrder && dragColumns ? placeOf(dragColumns, id) : null;
    if (from && target && target.id !== from.column) {
      // Into another column: beside the card it is over, or at the end when over the list. Back
      // in a column that keeps its order, the card is put beside none.
      const beside = target.id !== overId && target.id !== kept?.column;
      entered.current = beside ? { card: overId, below } : null;
    }
    setLayout((current) => (current ? moveOver(current, id, overId, below, kept) : current));
  }

  function endDrag() {
    escape.stop();
    scrollLimit.stop();
    entered.current = null;
    setHomeColumn(null);
    setDragColumns(null);
    setLayout(null);
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    endDrag();
    // The nearest card or list is always "over", so a drop far from the board would still move
    // the card; a drop with the pointer outside the board counts as cancelled.
    if (pointer.droppedOutside(sectionRef.current) || !over || !layout) return;
    const id = String(active.id);
    // Where the card is in the layout of the drag, counting only cards the props still hold.
    const place = placeOf(shownColumns, id);
    const column = place && shownColumns.find((other) => other.id === place.column);
    if (!place || !column) return;
    const overIndex = column.ids.indexOf(String(over.id));
    const wanted = String(over.id) !== id && overIndex >= 0 ? overIndex : place.index;
    const last = placesIn(screenColumns, id, column.id) - 1;
    const to = { column: column.id, index: Math.max(0, Math.min(wanted, last)) };
    commit(id, to, 'drag', dragColumns ?? screenColumns);
  }

  const shared = useMemo<CardShared>(
    () => ({
      labels,
      reducedMotion,
      renderCard: renderCard as RenderCard,
      onOpen: setMenuFor,
      onClose: closeMenu,
      focusHandle,
      registerHandle,
    }),
    [labels, reducedMotion, renderCard, closeMenu, focusHandle, registerHandle],
  );

  // Only the card whose menu is open works out its moves, against the columns on screen.
  let menu: OpenMenu | null = null;
  const menuColumn = menuFor === null ? null : (placeOf(shownColumns, menuFor)?.column ?? null);
  if (menuFor !== null && menuColumn !== null) {
    const card = menuFor;
    const available = menuMoves(screenColumnsFor(card), card);
    menu = {
      enabled: available,
      reorder: available.reorder,
      columnTargets: available.columns.map((id) => ({ id, title: titleOf(id) })),
      onMove: moveWithin,
      onMoveToColumn: (column) => moveToColumn(card, column),
      onMoveTo:
        dialogColumnsOf(menuColumn, available).length > 0
          ? (theme) => openDialog(card, theme)
          : undefined,
    };
  }

  // One dialog, for the card whose menu chose "Move to…", while the card is still in the data.
  // Its columns are the card's own, when it can be reordered, then each other one that takes the
  // card, as on screen.
  const dialogItem = dialogFor === null ? undefined : byId.get(dialogFor);
  const dialogPlace = dialogFor === null ? null : placeOf(screenColumns, dialogFor);
  const dialogColumns =
    !readOnly && dialogFor !== null && dialogPlace !== null
      ? dialogColumnsOf(dialogPlace.column, menuMoves(screenColumnsFor(dialogFor), dialogFor))
      : null;
  // No column left to choose: closed for good, so it does not open by itself when one comes back.
  if (dialogColumns?.length === 0) setDialogFor(null);
  const dialog =
    dialogFor !== null &&
    dialogItem !== undefined &&
    dialogPlace !== null &&
    dialogColumns?.length ? (
      <MoveDialog
        key={dialogFor}
        label={getLabel(dialogItem)}
        current={dialogPlace}
        columns={dialogColumns.map((id) => ({ id, title: titleOf(id) }))}
        placesIn={(column) => placesIn(screenColumns, dialogFor, column)}
        theme={dialogTheme}
        labels={labels}
        onSubmit={(to) => {
          setDialogFor(null);
          moveTo(dialogFor, to);
        }}
        onCancel={() => setDialogFor(null)}
        onCloseAutoFocus={(event) => {
          // The dialog has no trigger to return focus to: back to the card's handle, in its new
          // column after a move to another one.
          event.preventDefault();
          focusHandle(dialogFor);
        }}
      />
    ) : null;

  const setSection = useCallback(
    (node: HTMLElement | null) => {
      sectionRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  const lanes = columns.map((column, index) => {
    const ids = shownColumns[index]?.ids ?? NO_IDS;
    if (readOnly) {
      return (
        <ReadOnlyLane
          key={column.id}
          column={column}
          ids={ids}
          byId={byId}
          headingAs={columnHeadingAs}
          renderCard={shared.renderCard}
        />
      );
    }
    const holdsMenu = menuColumn === column.id;
    return (
      <SortableLane
        key={column.id}
        column={column}
        ids={ids}
        byId={byId}
        getLabel={getLabel as (item: unknown) => string}
        headingAs={columnHeadingAs}
        open={isOpen(column)}
        keepsOrder={keepsHomeOrder && column.id === homeColumn}
        menuCard={holdsMenu ? menuFor : null}
        menu={holdsMenu ? menu : null}
        shared={shared}
      />
    );
  });

  return (
    <section
      {...sectionProps}
      ref={setSection}
      data-board=""
      data-dragging={layout !== null ? 'true' : undefined}
      className={cn(
        // `overflow-x-auto` alone makes the board a box that scrolls up and down too:
        // `overflow-y-hidden` keeps a person from scrolling it that way. It does not stop a
        // script, such as dnd-kit's auto-scroll during a drag; the scroll limit does
        // (`useScrollLimit`).
        'relative flex snap-x snap-mandatory gap-4 overflow-x-auto overflow-y-hidden pb-2 data-[dragging=true]:snap-none md:snap-none',
        className,
      )}
    >
      {readOnly ? (
        lanes
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={pointer.collisionDetection}
          accessibility={ACCESSIBILITY}
          onDragStart={handleDragStart}
          onDragOver={handleDragOver}
          onDragEnd={handleDragEnd}
          onDragCancel={endDrag}
        >
          {lanes}
        </DndContext>
      )}
      <StatusRegion message={drops.message} data-sortable-status="" />
      {dialog}
    </section>
  );
}

Board.displayName = 'Board';

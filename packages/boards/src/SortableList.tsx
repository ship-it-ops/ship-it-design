'use client';

import { closestCenter, DndContext, type DragEndEvent } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn, StatusRegion } from '@ship-it-ui/ui';
import {
  forwardRef,
  useCallback,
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
import { menuMoves, neighbours, reorder, type ColumnIds } from './move';
import { MoveDialog } from './MoveDialog';
import { MoveHandle, type MenuMove, type MoveHandleProps } from './MoveHandle';
import type { SortableMove } from './types';

/** What `renderItem` is told about the row it renders. */
export interface SortableItemState {
  /** The row's index in the order on screen. */
  index: number;
  /** Whether the row is being dragged. */
  dragging: boolean;
}

export interface SortableListProps<T> extends Omit<HTMLAttributes<HTMLUListElement>, 'children'> {
  /** The items, in the order to show them. The list is controlled: it shows this order. */
  items: readonly T[];
  /**
   * The item's id. Ids must be unique and stable: the list keeps a row, its pending move and
   * its focus by id across renders.
   */
  getId: (item: T) => string;
  /**
   * The item's name: read aloud in announcements and in its handle's name ("Move {label}"). An
   * id means nothing read aloud.
   */
  getLabel: (item: T) => string;
  /**
   * The row's content, shown beside its handle. It must not return an `li`: the list renders
   * each row's `li` itself.
   */
  renderItem: (item: T, state: SortableItemState) => ReactNode;
  /**
   * Called once for each completed move, with every id in the new order and the move. Apply the
   * move at once, or later after saving. Return `false` to refuse it (a locked row, a rule the
   * move breaks): the list then puts a dragged row back at once and announces that the item was
   * not moved. A move neither applied nor refused within 10 seconds is announced as not moved.
   */
  onReorder: (ids: string[], move: SortableMove) => void | false;
  /**
   * Called with each sentence the list announces through its status region, never with an empty
   * one. For a page that also shows the announcement (a visible status line, a toast); the list
   * announces to screen readers either way.
   */
  onAnnounce?: (message: string) => void;
  /** Renders the rows without handles, for a list that cannot be reordered now (a filtered view). */
  readOnly?: boolean;
  /** Shown in place of the list when there are no items. */
  empty?: ReactNode;
  /** Classes merged onto each row's `li`. */
  itemClassName?: string;
  /** Replaces any of the list's words: the handle's name, the menu's items and the announcements. */
  labels?: Partial<SortableLabels>;
}

/** The id of the list's one column, for the move and feedback functions it shares with the board. */
const LIST = 'list';

const ROW = 'border-border bg-panel flex items-center gap-2 rounded-md border pe-3';
const CONTENT = 'min-w-0 flex-1 py-2';

interface SortableRowProps {
  id: string;
  className?: string;
  /** Rows do not animate under `prefers-reduced-motion`. */
  reducedMotion: boolean;
  /** The row's handle, without what `useSortable` gives it. */
  handle: Omit<MoveHandleProps, 'listeners' | 'setActivatorNodeRef'>;
  /** The row's content, told whether the row is being dragged. */
  children: (dragging: boolean) => ReactNode;
}

/** One row a person can drag by its handle. */
const SortableRow = forwardRef<HTMLLIElement, SortableRowProps>(function SortableRow(
  { id, className, reducedMotion, handle, children },
  ref,
) {
  const { setNodeRef, setActivatorNodeRef, listeners, transform, transition, isDragging } =
    useSortable({ id, transition: reducedMotion ? null : undefined });
  const setRow = useCallback(
    (node: HTMLLIElement | null) => {
      setNodeRef(node);
      assignRef(ref, node);
    },
    [ref, setNodeRef],
  );
  return (
    <li
      ref={setRow}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      data-dragging={isDragging ? 'true' : undefined}
      className={cn(ROW, DRAGGED_ROW, className)}
    >
      <MoveHandle {...handle} listeners={listeners} setActivatorNodeRef={setActivatorNodeRef} />
      <div className={CONTENT}>{children(isDragging)}</div>
    </li>
  );
});

SortableRow.displayName = 'SortableRow';

/**
 * SortableList — a list whose rows a person can put in order. Each row has one handle: dragging
 * it with a pointer or a finger moves the row, and a click on it, or Enter, Space or ArrowDown
 * while it has focus, opens a menu with "Move up", "Move down", "Move to top" and "Move to
 * bottom", then "Move to…", which opens a dialog where the row's position is typed. The menu is
 * the way for a keyboard, a screen reader, and anyone who cannot drag; there is no keyboard
 * dragging mode.
 *
 * The list is controlled: it reports each move through `onReorder` and shows the order it is
 * given. After a drop it keeps showing the dropped order while the caller saves, and it announces
 * what became of each move through a status region.
 */
export function SortableList<T>(props: SortableListProps<T> & { ref?: Ref<HTMLUListElement> }) {
  const {
    items,
    getId,
    getLabel,
    renderItem,
    onReorder,
    onAnnounce,
    readOnly = false,
    empty,
    itemClassName,
    labels: labelOverrides,
    className,
    ref,
    ...listProps
  } = props;
  const labels = withDefaultLabels(defaultSortableLabels, labelOverrides);

  const byId = new Map<string, T>();
  for (const item of items) byId.set(getId(item), item);
  const dataIds = items.map((item) => getId(item));
  const columns: ColumnIds[] = [{ id: LIST, ids: dataIds, acceptsDrop: false }];

  const [menuFor, setMenuFor] = useState<string | null>(null);
  // The item whose "Move to…" dialog is open, and the theme its handle's menu was given.
  const [dialogFor, setDialogFor] = useState<string | null>(null);
  const [dialogTheme, setDialogTheme] = useState<string | undefined>(undefined);
  const reducedMotion = useReducedMotion();
  const listRef = useRef<HTMLUListElement | null>(null);
  const { focusHandle, registerHandle, isOwnHandle, hadFocus } = useHandleMap();
  const escape = useEscapeGuard();
  const scrollLimit = useScrollLimit();
  const sensors = useDragSensors();
  const pointer = useDropPointer(closestCenter);

  const closeMenu = useCallback(() => setMenuFor(null), []);

  // The order a drop produced, shown while a dragged move in it waits for the caller.
  const drops = useDroppedLayout<string[]>({
    columns,
    sentence: (event) => {
      const item = byId.get(event.id);
      const where = {
        label: item === undefined ? event.id : getLabel(item),
        position: event.place.index + 1,
        total: dataIds.length,
      };
      if (event.kind === 'moved') return labels.moved(where);
      if (event.kind === 'putBack') return labels.putBack(where);
      return labels.notMoved(where);
    },
    focusHandle,
    isOwnHandle,
    hadFocus,
    onAnnounce,
  });

  // The order on screen: the dropped order while a dragged move waits, else the data's.
  const shown = drops.dropped ? drops.dropped.filter((id) => byId.has(id)) : dataIds;

  /**
   * Every completed move, from a drag or the menu, goes through here. `against` is the order on
   * screen the move was computed against.
   */
  function commit(
    ids: string[],
    move: SortableMove,
    source: PendingMove['source'],
    against: string[],
  ) {
    const answer = onReorder(ids, move);
    const around = neighbours(against, move.from);
    const pendingMove: PendingMove = {
      id: move.id,
      from: { column: LIST, index: move.from },
      to: { column: LIST, index: move.to },
      afterId: move.afterId,
      beforeId: move.beforeId,
      fromAfterId: around.afterId,
      fromBeforeId: around.beforeId,
      source,
    };
    drops.settle(pendingMove, answer, against, ids);
  }

  /** Moves the item to index `to` of the order on screen, as the menu and its dialog do. */
  function moveTo(id: string, to: number) {
    const result = reorder(shown, id, to);
    // A menu move waits for the data: the order on screen does not change until it shows it.
    if (result) commit(result.ids, result.move, 'menu', shown);
  }

  function moveFromMenu(id: string, kind: MenuMove) {
    const index = shown.indexOf(id);
    const to =
      kind === 'up'
        ? index - 1
        : kind === 'down'
          ? index + 1
          : kind === 'top'
            ? 0
            : shown.length - 1;
    moveTo(id, to);
  }

  function openDialog(id: string, theme: string | undefined) {
    setDialogFor(id);
    setDialogTheme(theme);
  }

  // One dialog, for the item whose menu chose "Move to…", while the item is still in the data.
  const dialogItem = dialogFor === null ? undefined : byId.get(dialogFor);
  const dialog =
    dialogFor !== null && dialogItem !== undefined ? (
      <MoveDialog
        key={dialogFor}
        label={getLabel(dialogItem)}
        current={{ column: LIST, index: shown.indexOf(dialogFor) }}
        placesIn={() => shown.length}
        theme={dialogTheme}
        labels={labels}
        onSubmit={(to) => {
          setDialogFor(null);
          moveTo(dialogFor, to.index);
        }}
        onCancel={() => setDialogFor(null)}
        onCloseAutoFocus={(event) => {
          // The dialog has no trigger to return focus to: back to the item's handle.
          event.preventDefault();
          focusHandle(dialogFor);
        }}
      />
    ) : null;

  function handleDragStart() {
    escape.start();
    scrollLimit.start(listRef.current);
  }

  function endDrag() {
    escape.stop();
    scrollLimit.stop();
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    endDrag();
    // The nearest row is always "over" while the list has rows, so a drop far from the list would
    // reorder; a drop with the pointer outside the list counts as cancelled.
    if (pointer.droppedOutside(listRef.current) || !over || over.id === active.id) return;
    const result = reorder(shown, String(active.id), shown.indexOf(String(over.id)));
    if (result) commit(result.ids, result.move, 'drag', shown);
  }

  const setListRef = useCallback(
    (node: HTMLUListElement | null) => {
      listRef.current = node;
      assignRef(ref, node);
    },
    [ref],
  );

  const status = <StatusRegion message={drops.message} data-sortable-status="" />;
  const listClassName = cn('m-0 flex list-none flex-col gap-2 p-0', className);

  if (items.length === 0) {
    return (
      <>
        {empty ?? <ul {...listProps} ref={setListRef} className={listClassName} />}
        {status}
      </>
    );
  }

  if (readOnly) {
    return (
      <>
        <ul {...listProps} ref={setListRef} className={listClassName}>
          {shown.map((id, index) => {
            const item = byId.get(id) as T;
            return (
              <li key={id} className={cn(ROW, 'ps-3', itemClassName)}>
                <div className={CONTENT}>{renderItem(item, { index, dragging: false })}</div>
              </li>
            );
          })}
        </ul>
        {status}
      </>
    );
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={pointer.collisionDetection}
        accessibility={ACCESSIBILITY}
        onDragStart={handleDragStart}
        onDragEnd={handleDragEnd}
        onDragCancel={endDrag}
      >
        <SortableContext items={shown} strategy={verticalListSortingStrategy}>
          <ul {...listProps} ref={setListRef} className={listClassName}>
            {shown.map((id, index) => {
              const item = byId.get(id) as T;
              const open = menuFor === id;
              return (
                <SortableRow
                  key={id}
                  id={id}
                  className={itemClassName}
                  reducedMotion={reducedMotion}
                  handle={{
                    id,
                    label: getLabel(item),
                    labels,
                    open,
                    // The disabled items come from the order on screen; only an open menu needs them.
                    enabled: open
                      ? menuMoves([{ id: LIST, ids: shown, acceptsDrop: false }], id)
                      : NO_MOVES,
                    onOpen: setMenuFor,
                    onClose: closeMenu,
                    onMove: moveFromMenu,
                    onMoveTo: (theme) => openDialog(id, theme),
                    focusHandle,
                    registerHandle,
                  }}
                >
                  {(dragging) => renderItem(item, { index, dragging })}
                </SortableRow>
              );
            })}
          </ul>
        </SortableContext>
      </DndContext>
      {status}
      {dialog}
    </>
  );
}

SortableList.displayName = 'SortableList';

'use client';

// What the sortable list and the board share about dragging and moving: the pointer sensor,
// dnd-kit's own words switched off, the Escape guard, the limit on scrolling during a drag, the
// reduced-motion state, the map of handles, the check for a drop outside the component, and the
// layout shown after a drop while its move waits for the caller. Internal: not exported from the
// package.
import {
  PointerSensor,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
} from '@dnd-kit/core';
import { useCallback, useEffect, useRef, useState, type Ref } from 'react';

import type { PendingMove } from './feedback';
import type { MenuMove } from './MoveHandle';
import { useMoveFeedback, type MoveFeedbackOptions } from './useMoveFeedback';

/** A press becomes a drag once the pointer has moved 4px; a shorter press is a click. */
const POINTER = { activationConstraint: { distance: 4 } };

/** The one sensor: a pointer or a finger on a handle. There is no keyboard dragging mode. */
export function useDragSensors() {
  return useSensors(useSensor(PointerSensor, POINTER));
}

/**
 * dnd-kit's own announcements read raw ids, and its instructions describe a keyboard drag these
 * components do not have. Each says what happened through its own status region.
 */
const SILENT: Announcements = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
};
export const ACCESSIBILITY = { announcements: SILENT, screenReaderInstructions: { draggable: '' } };

/** A dragged row or card is marked by an outline, which forced colours keep, not by a shadow. */
export const DRAGGED_ROW =
  'data-[dragging=true]:outline-accent data-[dragging=true]:relative data-[dragging=true]:z-10 data-[dragging=true]:outline-2';

/** The moves of a closed menu: none is shown, so none is worked out. */
export const NO_MOVES: Readonly<Record<MenuMove, boolean>> = {
  up: false,
  down: false,
  top: false,
  bottom: false,
};

/** Assigns `node` to a ref the caller passed, of either kind. */
export function assignRef<E>(ref: Ref<E> | undefined, node: E | null) {
  if (typeof ref === 'function') ref(node);
  else if (ref) (ref as { current: E | null }).current = node;
}

/** A point in the viewport. */
type Point = { x: number; y: number };

export interface DropPointer {
  /** `detection`, which also keeps where the pointer is: give it to `DndContext`. */
  collisionDetection: CollisionDetection;
  /**
   * Whether the drag that just ended let go with the pointer outside `element`. dnd-kit always
   * names the nearest target, so a drop far from the component would still move something; such
   * a drop counts as cancelled. Call it when the drag ends: it measures `element` then, never
   * during a render.
   */
  droppedOutside: (element: Element | null) => boolean;
}

/**
 * Keeps where the pointer is during a drag. dnd-kit gives every call of a collision detection
 * `pointerCoordinates`: the pointer's place in the viewport, as the pointer events gave it, with
 * no scroll in it. The `delta` of the drag's end event cannot stand in for it: it adds the scroll
 * of the scrolling ancestors since the drag began, and takes off how far the dragged element
 * itself has moved in the layout (a card shown in another column), so after either, where the
 * pointer was pressed plus `delta` is not where the pointer is.
 */
export function useDropPointer(detection: CollisionDetection): DropPointer {
  const pointer = useRef<Point | null>(null);

  const collisionDetection = useCallback<CollisionDetection>(
    (args) => {
      pointer.current = args.pointerCoordinates;
      return detection(args);
    },
    [detection],
  );

  const droppedOutside = useCallback((element: Element | null) => {
    const at = pointer.current;
    pointer.current = null;
    const rect = element?.getBoundingClientRect();
    return Boolean(
      at &&
      rect &&
      (at.x < rect.left || at.x > rect.right || at.y < rect.top || at.y > rect.bottom),
    );
  }, []);

  return { collisionDetection, droppedOutside };
}

/**
 * Keeps a `Drawer` or `Dialog` around the component open on Escape during a drag. dnd-kit cancels
 * a drag on Escape from a bubble-phase listener on the document, after the overlay has taken the
 * key and closed. Marking the key handled first keeps the overlay open; dnd-kit still cancels.
 * Call `start` when a drag starts and `stop` when it ends.
 */
export function useEscapeGuard(): { start: () => void; stop: () => void } {
  const stopEscape = useRef<(() => void) | null>(null);

  const start = useCallback(() => {
    stopEscape.current?.();
    const keepOverlayOpen = (event: KeyboardEvent) => {
      if (event.key === 'Escape') event.preventDefault();
    };
    window.addEventListener('keydown', keepOverlayOpen, true);
    stopEscape.current = () => window.removeEventListener('keydown', keepOverlayOpen, true);
  }, []);

  const stop = useCallback(() => {
    stopEscape.current?.();
    stopEscape.current = null;
  }, []);

  useEffect(() => {
    const current = stopEscape;
    return () => current.current?.();
  }, []);

  return { start, stop };
}

/** How far an element is scrolled, or may be. `left` is negative in a right-to-left page. */
export interface ScrollOffset {
  top: number;
  left: number;
}

/** `value` held to at most `most` in size, keeping its sign. */
function heldTo(value: number, most: number): number {
  if (Math.abs(value) <= most) return value;
  // `0 - most` rather than `-most`, which is -0 when there is no room.
  return value < 0 ? 0 - most : most;
}

/**
 * Where an element scrolled to `at` during a drag is held: no further than `room`, how far it
 * could scroll when the drag began, plus how much the component has `grown` since, in height
 * and width (0 for the component's own element). `left` keeps its sign: in a right-to-left page
 * `scrollLeft` runs from 0 downward. Scrolling back is never held, and a component that shrank
 * takes no room away.
 */
export function heldScroll(
  at: ScrollOffset,
  room: ScrollOffset,
  grown: { height: number; width: number },
): ScrollOffset {
  return {
    top: Math.min(at.top, room.top + Math.max(0, grown.height)),
    left: heldTo(at.left, room.left + Math.max(0, grown.width)),
  };
}

/** How far `element` can scroll now: `scrollTop`'s most, and `scrollLeft`'s most in size. */
function roomOf(element: Element): ScrollOffset {
  return {
    top: Math.max(0, element.scrollHeight - element.clientHeight),
    left: Math.max(0, element.scrollWidth - element.clientWidth),
  };
}

/**
 * Keeps every element around the component from scrolling further during a drag than it could
 * when the drag began. The dragged row or card is moved with a CSS transform, which the browser
 * counts as content to scroll to: held at or past the edge of a scrolling element, dnd-kit's
 * auto-scroll would scroll on as fast as the room grows, and take the rows, cards and columns
 * out of view. Scrolling that was possible when the drag began still works, back as well as on.
 *
 * Call `start` with the component's own element when a drag starts, before the item has moved,
 * and `stop` when it ends or is cancelled; it also stops when the component unmounts.
 */
export function useScrollLimit(): { start: (root: HTMLElement | null) => void; stop: () => void } {
  const stopLimit = useRef<(() => void) | null>(null);

  const start = useCallback((root: HTMLElement | null) => {
    stopLimit.current?.();
    stopLimit.current = null;
    if (!root) return;
    const page = root.ownerDocument;
    // The room of the component's element and of each element around it, and of the page's
    // scrolling element. Only the elements around it grow with it.
    const rooms = new Map<Element, { room: ScrollOffset; grows: boolean }>();
    for (let element: Element | null = root; element; element = element.parentElement) {
      rooms.set(element, { room: roomOf(element), grows: element !== root });
    }
    const scrolling = page.scrollingElement;
    if (scrolling && !rooms.has(scrolling)) {
      rooms.set(scrolling, { room: roomOf(scrolling), grows: true });
    }
    const height = root.offsetHeight;
    const width = root.offsetWidth;

    // In the capture phase, so the element is back within its room before dnd-kit, listening
    // on the element itself or on the window, reads where it is.
    const onScroll = (event: Event) => {
      // The page's own scroll comes from the document.
      const target =
        event.target === page ? (page.scrollingElement ?? page.documentElement) : event.target;
      const limit = rooms.get(target as Element);
      if (!limit) return;
      const element = target as Element;
      const grown = limit.grows
        ? { height: root.offsetHeight - height, width: root.offsetWidth - width }
        : { height: 0, width: 0 };
      const at = { top: element.scrollTop, left: element.scrollLeft };
      const held = heldScroll(at, limit.room, grown);
      if (held.top !== at.top) element.scrollTop = held.top;
      if (held.left !== at.left) element.scrollLeft = held.left;
    };
    page.addEventListener('scroll', onScroll, true);
    stopLimit.current = () => page.removeEventListener('scroll', onScroll, true);
  }, []);

  const stop = useCallback(() => {
    stopLimit.current?.();
    stopLimit.current = null;
  }, []);

  useEffect(() => {
    const current = stopLimit;
    return () => current.current?.();
  }, []);

  return { start, stop };
}

/** Whether `prefers-reduced-motion: reduce` matches: rows and cards then do not animate. */
export function useReducedMotion(): boolean {
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    // A read of the browser after mount, so the server's markup and the first render agree.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReducedMotion(query.matches);
    const onChange = () => setReducedMotion(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reducedMotion;
}

export interface HandleMap {
  /** Focuses the handle of the item with this id, wherever its row or card now is. */
  focusHandle: (id: string) => void;
  /** A handle's ref: called with the button, and with `null` when it goes. */
  registerHandle: (id: string, node: HTMLButtonElement | null) => void;
  /** Whether the element is one of these handles. */
  isOwnHandle: (element: Element) => boolean;
  /**
   * Whether the handle of the item with this id was the last element in the page to take focus,
   * and has not lost it to the person since. Still true once that handle has left the page with
   * focus on it, or lost focus as its row moved: focus then goes to the page, with no event, or
   * in Chrome with a focusout just before. False once another element takes focus, or once the
   * handle loses focus and stays where it was, as when the person clicks plain text.
   */
  hadFocus: (id: string) => boolean;
}

/** The component's handles, by item id, so focus can follow an item to its new place. */
export function useHandleMap(): HandleMap {
  const handles = useRef(new Map<string, HTMLButtonElement>());

  const focusHandle = useCallback((id: string) => {
    handles.current.get(id)?.focus();
  }, []);

  const registerHandle = useCallback((id: string, node: HTMLButtonElement | null) => {
    if (node) {
      handles.current.set(id, node);
      return;
    }
    // A card moved to another column gets a new handle there, and the old one is removed in the
    // same commit, in either order. Once the commit is done, forget the handle only if the one
    // stored has left the page.
    queueMicrotask(() => {
      const stored = handles.current.get(id);
      if (stored && !stored.isConnected) handles.current.delete(id);
    });
  }, []);

  const isOwnHandle = useCallback(
    (element: Element) => [...handles.current.values()].some((node) => node === element),
    [],
  );

  // The item whose handle last took focus, or `null` once any other element has taken it, or
  // once that handle has lost focus and stayed where it was.
  const focused = useRef<string | null>(null);
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      focused.current = null;
      for (const [id, node] of handles.current) {
        if (node === event.target) focused.current = id;
      }
    };
    const onFocusOut = (event: FocusEvent) => {
      const id = focused.current;
      const node = id === null ? undefined : handles.current.get(id);
      if (!node || node !== event.target) return;
      // Chrome says a handle lost focus just before it leaves the page, or before its row is
      // moved, while it is still where it was: judge once that is done. A handle still in the
      // page, its row where it was, lost focus to the person, such as by a click on plain text.
      const row = node.closest('li') ?? node;
      const parent = row.parentNode;
      const next = row.nextSibling;
      queueMicrotask(() => {
        const stayed = node.isConnected && row.parentNode === parent && row.nextSibling === next;
        if (stayed && focused.current === id && node.ownerDocument.activeElement !== node) {
          focused.current = null;
        }
      });
    };
    document.addEventListener('focusin', onFocusIn);
    document.addEventListener('focusout', onFocusOut);
    return () => {
      document.removeEventListener('focusin', onFocusIn);
      document.removeEventListener('focusout', onFocusOut);
    };
  }, []);

  const hadFocus = useCallback((id: string) => focused.current === id, []);

  return { focusHandle, registerHandle, isOwnHandle, hadFocus };
}

export interface DroppedLayout<Layout> {
  /** The status region's text. */
  message: string;
  /**
   * The layout the last drop made, while a dragged move waits for the caller: shown in place of
   * the data, so a dropped item does not jump back while the caller saves. `null` otherwise.
   */
  dropped: Layout | null;
  /**
   * Settles a completed move: `answer` is what the caller's callback returned, `against` the
   * layout on screen the move was computed against, and `result` the layout it makes. Every move,
   * from a drag, the menu or a dialog, goes through here.
   */
  settle: (move: PendingMove, answer: void | false, against: Layout, result: Layout) => void;
  /** Whether a move of the item with this id waits for the caller. */
  isPending: (id: string) => boolean;
}

/**
 * Tells the user what became of each move (`useMoveFeedback`), and keeps the layout of a drop on
 * screen while its move waits. When a dragged move is refused or goes unanswered, the layout from
 * before that drop comes back at once while another dragged move still waits, so an earlier drop
 * waiting for its save stays where it was dropped; with none waiting, the data shows.
 */
export function useDroppedLayout<Layout>(
  options: Omit<MoveFeedbackOptions, 'onUnanswered'>,
): DroppedLayout<Layout> {
  const [dropped, setDropped] = useState<Layout | null>(null);
  // For each dropped move, the layout on screen its drop was computed against. Kept by the move,
  // not by its item's id: once the data has answered a drop, a later move of the same item that
  // goes unanswered is another move, and must not find the layout from before that drop. The map
  // lets an entry go when the feedback lets go of its move.
  const beforeDrop = useRef(new WeakMap<PendingMove, Layout>());

  const feedback = useMoveFeedback({
    ...options,
    onUnanswered: (move) => {
      // Only a dropped move has a layout from before its drop. A menu move never changed the
      // layout on screen, so it has nothing to undo, and a drop still waiting stays shown.
      const before = beforeDrop.current.get(move);
      if (before === undefined) return;
      setDropped(dragPendingBesides(move.id) ? before : null);
    },
  });

  /** Whether a dragged move of an item other than `id` waits for the caller. */
  function dragPendingBesides(id: string | null): boolean {
    for (const move of feedback.pending.values()) {
      if (move.source === 'drag' && move.id !== id) return true;
    }
    return false;
  }

  function settle(move: PendingMove, answer: void | false, against: Layout, result: Layout) {
    if (answer === false) {
      feedback.refuse(move);
      if (move.source === 'drag') {
        // Back at once; an earlier drop still waiting for its save stays where it was dropped.
        setDropped(dragPendingBesides(move.id) ? against : null);
      }
      return;
    }
    feedback.report(move);
    if (move.source === 'drag') {
      beforeDrop.current.set(move, against);
      setDropped(result);
    }
  }

  return {
    message: feedback.message,
    dropped: dropped !== null && dragPendingBesides(null) ? dropped : null,
    settle,
    isPending: (id) => feedback.pending.has(id),
  };
}

'use client';

// What the sortable list and the board share about dragging and moving: the pointer sensor,
// dnd-kit's own words switched off, the Escape guard, the reduced-motion state, the map of
// handles, the check for a drop outside the component, and the layout shown after a drop while
// its move waits for the caller. Internal: not exported from the package.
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
   * Whether the handle of the item with this id was the last element in the page to take focus.
   * Still true once that handle has left the page with focus on it, or lost focus as its row
   * moved: focus then goes to the page with no event.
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

  // The item whose handle last took focus, or `null` once any other element has taken it.
  const focused = useRef<string | null>(null);
  useEffect(() => {
    const onFocusIn = (event: FocusEvent) => {
      focused.current = null;
      for (const [id, node] of handles.current) {
        if (node === event.target) focused.current = id;
      }
    };
    document.addEventListener('focusin', onFocusIn);
    return () => document.removeEventListener('focusin', onFocusIn);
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
  // For each dragged item, the layout on screen its drop was computed against.
  const beforeDrop = useRef(new Map<string, Layout>());

  const feedback = useMoveFeedback({
    ...options,
    onUnanswered: (id) => {
      // Only a dropped item has a layout from before its drop. A menu move never changed the
      // layout on screen, so it has nothing to undo, and a drop still waiting stays shown.
      const before = beforeDrop.current.get(id);
      if (before === undefined) return;
      setDropped(dragPendingBesides(id) ? before : null);
      beforeDrop.current.delete(id);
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
        beforeDrop.current.delete(move.id);
      }
      return;
    }
    feedback.report(move);
    if (move.source === 'drag') {
      beforeDrop.current.set(move.id, against);
      setDropped(result);
    }
  }

  return {
    message: feedback.message,
    dropped: dropped !== null && dragPendingBesides(null) ? dropped : null,
    settle,
  };
}

'use client';

// What the sortable list and the board share about dragging and moving: the pointer sensor,
// dnd-kit's own words switched off, the Escape guard, the reduced-motion state, the map of
// handles, the check for a drop outside the component, and the layout shown after a drop while
// its move waits for the caller. Internal: not exported from the package.
import { PointerSensor, useSensor, useSensors, type Announcements } from '@dnd-kit/core';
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

/** Where the pointer was when a drag ended: where it was pressed, plus how far it moved. */
function pointerAtDrop(
  activatorEvent: Event | null,
  delta: { x: number; y: number },
): { x: number; y: number } | null {
  if (!activatorEvent || !('clientX' in activatorEvent) || !('clientY' in activatorEvent)) {
    return null;
  }
  const { clientX, clientY } = activatorEvent as MouseEvent;
  return { x: clientX + delta.x, y: clientY + delta.y };
}

/**
 * Whether a drag ended with the pointer outside `element`. dnd-kit always names the nearest
 * target, so a drop far from the component would still move something; such a drop counts as
 * cancelled. Measured when the drag ends, never during a render.
 */
export function droppedOutside(
  activatorEvent: Event | null,
  delta: { x: number; y: number },
  element: Element | null,
): boolean {
  const pointer = pointerAtDrop(activatorEvent, delta);
  const rect = element?.getBoundingClientRect();
  return Boolean(
    pointer &&
    rect &&
    (pointer.x < rect.left ||
      pointer.x > rect.right ||
      pointer.y < rect.top ||
      pointer.y > rect.bottom),
  );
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

  return { focusHandle, registerHandle, isOwnHandle };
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
      setDropped(dragPendingBesides(id) ? (beforeDrop.current.get(id) ?? null) : null);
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
